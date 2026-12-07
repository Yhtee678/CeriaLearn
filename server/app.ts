import express, { type ErrorRequestHandler } from 'express'
import type { DatabaseSync } from 'node:sqlite'
import { attemptIdPattern, identifierPattern, type ActivityResult } from '../shared/contracts'
import { ProgressRepository } from './database'
import { teacherRoutes, type TeacherConfig } from './teacher'

function activityResult(value: unknown): ActivityResult | undefined {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 7) return
  const { attemptId, studentId, activityId, score, maxScore, pointsEarned, completionTime } = value as Record<string, unknown>
  if (typeof attemptId !== 'string' || !attemptIdPattern.test(attemptId) ||
      typeof studentId !== 'string' || !identifierPattern.test(studentId) ||
      typeof activityId !== 'string' || !identifierPattern.test(activityId) ||
      typeof score !== 'number' || !Number.isSafeInteger(score) || score < 0 ||
      typeof maxScore !== 'number' || !Number.isSafeInteger(maxScore) || maxScore < 1 || score > maxScore ||
      typeof pointsEarned !== 'number' || !Number.isSafeInteger(pointsEarned) || pointsEarned !== 10 + 2 * score ||
      typeof completionTime !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(completionTime)) return
  const timestamp = new Date(completionTime)
  if (!Number.isFinite(timestamp.valueOf()) || timestamp.toISOString() !== completionTime) return
  return { attemptId: attemptId.toLowerCase(), studentId, activityId, score, maxScore, pointsEarned, completionTime }
}

export function createApp(db: DatabaseSync, teacher?: TeacherConfig) {
  const app = express()
  const progress = new ProgressRepository(db)
  app.disable('x-powered-by')
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.use(express.json({ limit: '24kb' }))

  app.get('/api/students', (_req, res) => res.json(progress.listActive()))
  app.post('/api/progress', (req, res) => {
    const result = activityResult(req.body)
    if (!result) return res.status(400).json({ code: 'INVALID_RESULT', message: 'Invalid activity result.' })
    switch (progress.submit(result)) {
      case 'unknown-student':
        return res.status(400).json({ code: 'UNKNOWN_STUDENT', message: 'Unknown student.' })
      case 'conflict':
        return res.status(409).json({ code: 'ATTEMPT_CONFLICT', message: 'This attempt ID already has a different result.' })
      case 'inserted':
        return res.status(201).json({ attemptId: result.attemptId, status: 'SYNCED' })
      case 'duplicate':
        return res.status(200).json({ attemptId: result.attemptId, status: 'SYNCED' })
    }
  })

  // One bounded global bucket keeps the public aggregate query inexpensive.
  let windowStarted = Date.now()
  let snapshotRequests = 0
  app.post('/api/students/coin-snapshot', (req, res) => {
    const now = Date.now()
    if (now - windowStarted >= 60_000) {
      windowStarted = now
      snapshotRequests = 0
    }
    if (snapshotRequests >= 120) {
      return res.set('Retry-After', String(Math.ceil((windowStarted + 60_000 - now) / 1000)))
        .status(429).json({ code: 'RATE_LIMIT', message: 'Try again shortly.' })
    }
    snapshotRequests++
    const ids: unknown = req.body?.attemptIds
    if (!req.body || Object.keys(req.body).length !== 1 || !Array.isArray(ids) || ids.length > 500 ||
        !ids.every(id => typeof id === 'string' && attemptIdPattern.test(id))) {
      return res.status(400).json({ code: 'INVALID_ATTEMPT_IDS', message: 'Provide up to 500 distinct attempt IDs.' })
    }
    const canonicalIds = ids.map(id => id.toLowerCase())
    if (new Set(canonicalIds).size !== canonicalIds.length) {
      return res.status(400).json({ code: 'INVALID_ATTEMPT_IDS', message: 'Attempt IDs must be distinct.' })
    }
    const snapshot = progress.coinSnapshot(canonicalIds)
    const receipts = new Set(snapshot.includedAttemptIds)
    res.json({ ...snapshot, includedAttemptIds: ids.filter(id => receipts.has(id.toLowerCase())) })
  })

  app.use('/api', teacherRoutes(db, teacher))
  app.use('/api', (_req, res) => res.status(404).json({ code: 'NOT_FOUND', message: 'Unknown API route.' }))
  const errors: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) return next(error)
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      return res.status(400).json({ code: 'INVALID_JSON', message: 'Invalid or oversized JSON body.' })
    }
    res.status(500).json({ code: 'SERVER_ERROR', message: 'The request could not be completed.' })
  }
  app.use(errors)
  return app
}
