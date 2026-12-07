import { createApp } from './app'
import { openDatabase } from './database'

const db = await openDatabase(process.env.CERIA_DB_PATH ?? 'data/cerialearn.sqlite')
const port = Number(process.env.PORT ?? 3000)
const { CERIA_ORIGIN: origin, CERIA_PIN_HASH: pinHash, CERIA_CSRF_SECRET: csrfSecret } = process.env
const teacher = origin && pinHash && csrfSecret ? { origin, pinHash, csrfSecret } : undefined
const server = createApp(db, teacher).listen(port, '127.0.0.1', () => {
  console.log('CeriaLearn API listening on port ' + port)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => db.close()))
}
