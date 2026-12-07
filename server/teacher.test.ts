import { randomBytes, scryptSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import { openDatabase } from './database'

describe('teacher security and student management', () => {
  it('requires authentication and CSRF, distinguishes stale edits, and revokes the current session', async () => {
    const db = await openDatabase(':memory:')
    const salt = randomBytes(16)
    const pin = '0' + String(randomBytes(2).readUInt16BE()).padStart(5, '0')
    const app = createApp(db, {
      origin: 'http://localhost:5173',
      pinHash: salt.toString('hex') + ':' + scryptSync(pin, salt, 64).toString('hex'),
      csrfSecret: randomBytes(32).toString('hex'),
    })
    const server = app.listen(0, '127.0.0.1')
    try {
      await new Promise<void>((resolve, reject) => server.once('listening', resolve).once('error', reject))
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('Missing HTTP server address')
      const api = 'http://127.0.0.1:' + address.port + '/api'
      const request = (path: string, method = 'GET', body?: unknown, headers?: Record<string, string>) =>
        fetch(api + path, {
          method, headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173', ...headers },
          body: body === undefined ? undefined : JSON.stringify(body),
        })
      expect((await request('/progress?studentId=ST001')).status).toBe(401)
      expect((await request('/teacher/students', 'POST', {})).status).toBe(401)
      expect((await request('/teacher/auth/login', 'POST', { pin }, { Origin: 'https://invalid.example' })).status).toBe(403)
      const login = await request('/teacher/auth/login', 'POST', { pin })
      expect(login.status).toBe(200)
      expect(login.headers.get('cache-control')).toBe('no-store')
      const cookie = login.headers.get('set-cookie') ?? ''
      expect(cookie).not.toContain('Domain=')
      const originalSession = db.prepare('SELECT token_hash, last_seen_at FROM teacher_sessions').get()!
      expect(originalSession.token_hash).not.toBe(cookie.split(';')[0].split('=')[1])
      expect(cookie).toContain('HttpOnly')
      expect(cookie).toContain('SameSite=Strict')
      const { csrfToken } = await login.json()
      const session = { Cookie: cookie.split(';')[0] }
      const authorized = { ...session, 'X-CSRF-Token': csrfToken }
      const otherLogin = await request('/teacher/auth/login', 'POST', { pin })
      const otherSession = { Cookie: otherLogin.headers.get('set-cookie')!.split(';')[0] }
      expect((await request('/teacher/auth/session', 'GET', undefined, session)).status).toBe(200)
      expect(db.prepare('SELECT last_seen_at FROM teacher_sessions').get()?.last_seen_at).toBe(originalSession.last_seen_at)
      const values = { displayName: 'Test learner', avatar: 'avatars/student-01.png' }
      expect((await request('/teacher/students', 'POST', values, session)).status).toBe(403)
      expect((await request('/teacher/students', 'POST', values, { ...authorized, Origin: 'https://invalid.example' })).status).toBe(403)
      expect((await request('/teacher/students', 'POST', { ...values, displayName: ' ' }, authorized)).status).toBe(400)
      expect((await request('/teacher/students', 'POST', { ...values, avatar: 'invalid' }, authorized)).status).toBe(400)
      const created = await request('/teacher/students', 'POST', values, authorized)
      expect(created.status).toBe(201)
      const { studentId, version } = await created.json()
      const path = '/teacher/students/' + studentId
      expect((await request(path, 'PATCH', { ...values, version }, authorized)).status).toBe(200)
      expect((await request(path, 'PATCH', { ...values, version }, authorized)).status).toBe(409)
      const archived = await request(path + '/archive', 'POST', { version: version + 1 }, authorized)
      expect(archived.status).toBe(200)
      expect(await (await request('/progress?studentId=' + studentId, 'GET', undefined, session)).json()).toEqual([])
      expect((await request('/teacher/auth/logout', 'POST', {}, authorized)).status).toBe(204)
      expect((await request('/teacher/auth/session', 'GET', undefined, session)).status).toBe(401)
      expect((await request('/teacher/auth/session', 'GET', undefined, otherSession)).status).toBe(200)

      const idleLogin = await request('/teacher/auth/login', 'POST', { pin })
      const idleCookie = { Cookie: idleLogin.headers.get('set-cookie')!.split(';')[0] }
      db.prepare('UPDATE teacher_sessions SET last_seen_at = ?').run(Date.now() - 16 * 60_000)
      expect((await request('/teacher/students?status=all', 'GET', undefined, idleCookie)).status).toBe(401)
      const absoluteLogin = await request('/teacher/auth/login', 'POST', { pin })
      const absoluteCookie = { Cookie: absoluteLogin.headers.get('set-cookie')!.split(';')[0] }
      db.prepare('UPDATE teacher_sessions SET expires_at = ?').run(Date.now() - 1)
      expect((await request('/progress?studentId=ST001', 'GET', undefined, absoluteCookie)).status).toBe(401)

      for (const invalid of [123456, '12345', 'abcdef', '999999', '999999']) {
        expect((await request('/teacher/auth/login', 'POST', { pin: invalid })).status).toBe(401)
      }
      const limited = await request('/teacher/auth/login', 'POST', { pin })
      expect(limited.status).toBe(429)
      expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0)
    } finally {
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
      db.close()
    }
  })
})
