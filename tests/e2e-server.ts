import { randomBytes, scryptSync } from 'node:crypto'
import express from 'express'
import { createApp } from '../server/app'
import { openDatabase } from '../server/database'

const db = await openDatabase(':memory:')
const salt = randomBytes(16)
const app = createApp(db, {
  origin: 'http://127.0.0.1:3100',
  pinHash: salt.toString('hex') + ':' + scryptSync('183726', salt, 64).toString('hex'),
  csrfSecret: randomBytes(32).toString('hex'),
})
app.use('/media', express.static('.reference/CeriaLearn-Consolidated-UIUX-Handoff-v2.1/public/assets', { maxAge: '1d' }))
app.use(express.static('dist'))
app.listen(3100, '127.0.0.1')
