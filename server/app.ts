import express, { type ErrorRequestHandler } from 'express'
import type { DatabaseSync } from 'node:sqlite'
import { registerProgressRoutes } from './api/progress'
import { ProgressRepository } from './database'
import { teacherRoutes, type TeacherConfig } from './teacher'

export function createApp(db: DatabaseSync, teacher?: TeacherConfig) {
  const app = express()
  const progress = new ProgressRepository(db)
  app.disable('x-powered-by')
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.use(express.json({ limit: '24kb' }))

  registerProgressRoutes(app, progress)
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
