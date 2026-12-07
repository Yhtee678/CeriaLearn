import express from 'express'
import { createApp } from './app'
import { openDatabase } from './database'

const db = await openDatabase(process.env.CERIA_DB_PATH ?? 'data/cerialearn.sqlite')
const port = Number(process.env.PORT ?? 3000)
const { CERIA_ORIGIN: origin, CERIA_PIN_HASH: pinHash, CERIA_CSRF_SECRET: csrfSecret } = process.env
const teacher = origin && pinHash && csrfSecret ? { origin, pinHash, csrfSecret } : undefined
const app = createApp(db, teacher)
const media = process.env.CERIA_MEDIA_PATH ?? '.reference/CeriaLearn-Consolidated-UIUX-Handoff-v2.1/public/assets'
app.use('/media', express.static(media, { index: false, fallthrough: false, maxAge: '1d' }))
app.use(express.static('dist'))
const server = app.listen(port, '127.0.0.1', () => {
  console.log('CeriaLearn API listening on port ' + port)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => db.close()))
}
