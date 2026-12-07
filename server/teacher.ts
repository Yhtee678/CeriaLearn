import { createHash, createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import type { DatabaseSync } from 'node:sqlite'
import { Router, type Request, type Response, type NextFunction } from 'express'
import { transaction } from './database'

const deriveKey = promisify(scrypt)
const idleTimeout = 15 * 60_000
const absoluteTimeout = 8 * 60 * 60_000
const throttleWindow = 5 * 60_000
const cookieName = 'ceria_teacher'
const studentColumns = 'student_id AS studentId, display_name AS displayName, avatar, archived_at AS archivedAt, created_at AS createdAt, updated_at AS updatedAt, version'

export interface TeacherConfig {
  origin: string
  pinHash: string
  csrfSecret: string
}

export function teacherRoutes(db: DatabaseSync, config?: TeacherConfig) {
  const routes = Router()
  const origin = config && new URL(config.origin)
  const secure = origin?.protocol === 'https:'
  if (config && (!origin || origin.origin !== config.origin ||
      (!secure && (origin.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname))) ||
      !/^[0-9a-f]{32}:[0-9a-f]{128}$/i.test(config.pinHash) ||
      !/^[0-9a-f]{64,}$/i.test(config.csrfSecret))) {
    throw new Error('Invalid teacher authentication configuration')
  }
  const [salt, hash] = config?.pinHash.split(':') ?? []
  const cookie = { path: '/', httpOnly: true, sameSite: 'strict' as const, secure }
  const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex')
  const csrf = (token: string) => createHmac('sha256', Buffer.from(config!.csrfSecret, 'hex')).update(token).digest('hex')
  const fail = (res: Response, status: number, code: string, message: string) => res.status(status).json({ code, message })
  const unauthorized = (res: Response) => fail(res, 401, 'UNAUTHORIZED', 'A valid teacher session is required.')
  const invalid = (res: Response) => fail(res, 400, 'INVALID_INPUT', 'Review the submitted values.')
  const missing = (res: Response) => fail(res, 404, 'UNKNOWN_STUDENT', 'Unknown student.')
  const sameOrigin = (req: Request) => !!config && req.get('origin') === config.origin
  const student = (id: string) => db.prepare('SELECT ' + studentColumns + ' FROM students WHERE student_id = ?').get(id)

  function session(req: Request) {
    const token = req.headers.cookie?.match(/(?:^|;\s*)ceria_teacher=([a-f\d]{64})(?:;|$)/)?.[1]
    if (!token || !config) return
    const digest = tokenHash(token)
    const now = Date.now()
    const row = db.prepare('SELECT last_seen_at, expires_at FROM teacher_sessions WHERE token_hash = ? AND expires_at > ? AND last_seen_at > ?')
      .get(digest, now, now - idleTimeout)
    if (row) return { digest, csrfToken: csrf(token), expiresAt: Math.min(Number(row.expires_at), Number(row.last_seen_at) + idleTimeout) }
  }

  function validCsrf(req: Request, expected: string) {
    const supplied = req.get('x-csrf-token')
    return sameOrigin(req) && !!supplied && /^[a-f\d]{64}$/.test(supplied) &&
      timingSafeEqual(Buffer.from(supplied, 'hex'), Buffer.from(expected, 'hex'))
  }

  function protect(req: Request, res: Response, next: NextFunction) {
    const current = session(req)
    if (!current) return unauthorized(res)
    if (req.method !== 'GET' && (!req.is('application/json') || !validCsrf(req, current.csrfToken))) {
      return fail(res, 403, 'FORBIDDEN', 'Request verification failed.')
    }
    if (req.method !== 'GET' || req.get('x-teacher-interaction') === '1') {
      db.prepare('UPDATE teacher_sessions SET last_seen_at = ? WHERE token_hash = ?').run(Date.now(), current.digest)
    }
    next()
  }

  routes.post('/teacher/auth/login', async (req, res) => {
    if (!config) return unauthorized(res)
    if (!sameOrigin(req) || !req.is('application/json')) return fail(res, 403, 'FORBIDDEN', 'Request verification failed.')
    const pin = req.body?.pin
    const now = Date.now()
    const ip = 'ip:' + tokenHash(req.ip ?? 'unknown')
    const buckets = [[ip, 5], ['global', 20]] as const
    const reservation = transaction(db, () => {
      db.prepare('DELETE FROM login_throttle WHERE window_start <= ?').run(now - throttleWindow)
      const get = db.prepare('SELECT window_start, failure_count FROM login_throttle WHERE bucket_key = ?')
      let retryAt = now
      for (const [key, limit] of buckets) {
        const row = get.get(key)
        if (row && Number(row.failure_count) >= limit) retryAt = Math.max(retryAt, Number(row.window_start) + throttleWindow)
      }
      if (retryAt > now) return { retryAt, windows: [] }
      const add = db.prepare(`INSERT INTO login_throttle VALUES (?, ?, 1)
        ON CONFLICT(bucket_key) DO UPDATE SET failure_count = failure_count + 1 RETURNING window_start`)
      return { retryAt, windows: buckets.map(([key]) => ({ key, window: Number(add.get(key, now)?.window_start) })) }
    }, true)
    if (reservation.retryAt > now) {
      res.set('Retry-After', String(Math.ceil((reservation.retryAt - now) / 1000)))
      return fail(res, 429, 'RATE_LIMIT', 'Try again shortly.')
    }
    if (typeof pin !== 'string' || !/^\d{6}$/.test(pin)) return unauthorized(res)
    const derived = await deriveKey(pin, Buffer.from(salt, 'hex'), 64) as Buffer
    if (!timingSafeEqual(derived, Buffer.from(hash, 'hex'))) return unauthorized(res)
    const token = randomBytes(32).toString('hex')
    const created = Date.now()
    transaction(db, () => {
      const release = db.prepare('UPDATE login_throttle SET failure_count = failure_count - 1 WHERE bucket_key = ? AND window_start = ?')
      for (const entry of reservation.windows) release.run(entry.key, entry.window)
      db.prepare('DELETE FROM teacher_sessions WHERE expires_at <= ? OR last_seen_at <= ?').run(created, created - idleTimeout)
      db.prepare('INSERT INTO teacher_sessions VALUES (?, ?, ?, ?)').run(tokenHash(token), created, created, created + absoluteTimeout)
    }, true)
    res.cookie(cookieName, token, { ...cookie, maxAge: absoluteTimeout })
      .json({ authenticated: true, csrfToken: csrf(token), expiresAt: created + idleTimeout })
  })

  routes.get('/teacher/auth/session', (req, res) => {
    const current = session(req)
    if (!current) return unauthorized(res)
    res.json({ authenticated: true, csrfToken: current.csrfToken, expiresAt: current.expiresAt })
  })

  routes.post('/teacher/auth/logout', (req, res) => {
    if (!sameOrigin(req)) return fail(res, 403, 'FORBIDDEN', 'Request verification failed.')
    const current = session(req)
    if (current && !validCsrf(req, current.csrfToken)) return fail(res, 403, 'FORBIDDEN', 'Request verification failed.')
    if (current) db.prepare('DELETE FROM teacher_sessions WHERE token_hash = ?').run(current.digest)
    res.clearCookie(cookieName, cookie).sendStatus(204)
  })

  routes.get('/progress', protect, (req, res) => {
    const id = req.query.studentId
    if (typeof id !== 'string' || !id) return invalid(res)
    if (!student(id)) return missing(res)
    res.json(db.prepare(`SELECT attempt_id AS attemptId, student_id AS studentId, activity_id AS activityId, score,
      max_score AS maxScore, points_earned AS pointsEarned, completion_time AS completionTime
      FROM activity_results WHERE student_id = ? ORDER BY completion_time DESC, attempt_id`).all(id))
  })

  routes.get('/teacher/students', protect, (req, res) => {
    const status = req.query.status ?? 'active'
    if (status !== 'active' && status !== 'archived' && status !== 'all') return invalid(res)
    res.json(db.prepare(`SELECT ${studentColumns} FROM students
      WHERE ? = 'all' OR (? = 'active' AND archived_at IS NULL) OR (? = 'archived' AND archived_at IS NOT NULL)
      ORDER BY created_at, student_id`).all(status, status, status))
  })

  function details(body: { displayName?: unknown; avatar?: unknown } | null | undefined) {
    const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : ''
    const avatar = body?.avatar
    if (!displayName || [...displayName].length > 40 || /\p{Cc}/u.test(displayName) ||
      typeof avatar !== 'string' || !/^avatars\/student-0[1-5]\.png$/.test(avatar)) return
    return { displayName, avatar }
  }

  routes.post('/teacher/students', protect, (req, res) => {
    const input = details(req.body)
    if (!input) return invalid(res)
    const id = randomUUID()
    const now = new Date().toISOString()
    db.prepare('INSERT INTO students (student_id, display_name, avatar, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
      .run(id, input.displayName, input.avatar, now, now)
    res.status(201).json(student(id))
  })

  function update(operation: 'edit' | 'archive' | 'restore') {
    return (req: Request<{ id: string }>, res: Response) => {
      const version = req.body?.version
      const input = operation === 'edit' ? details(req.body) : undefined
      if (!Number.isSafeInteger(version) || version < 1 || (operation === 'edit' && !input)) return invalid(res)
      const id = req.params.id
      const updated = transaction(db, () => {
        const previous = student(id)
        if (!previous) return null
        if ((operation === 'archive' && previous.archivedAt !== null) ||
            (operation === 'restore' && previous.archivedAt === null)) return previous
        if (previous.version !== version) return false
        const now = new Date().toISOString()
        if (input) {
          db.prepare('UPDATE students SET display_name = ?, avatar = ?, updated_at = ?, version = version + 1 WHERE student_id = ?')
            .run(input.displayName, input.avatar, now, id)
        } else {
          db.prepare('UPDATE students SET archived_at = ?, updated_at = ?, version = version + 1 WHERE student_id = ?')
            .run(operation === 'archive' ? now : null, now, id)
        }
        return student(id)
      }, true)
      if (updated === null) return missing(res)
      if (updated === false) return fail(res, 409, 'VERSION_CONFLICT', 'Reload this student and try again.')
      res.json(updated)
    }
  }

  routes.patch('/teacher/students/:id', protect, update('edit'))
  routes.post('/teacher/students/:id/archive', protect, update('archive'))
  routes.post('/teacher/students/:id/restore', protect, update('restore'))
  return routes
}
