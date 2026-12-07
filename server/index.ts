import { createApp } from './app'
import { openDatabase } from './database'

const db = await openDatabase(process.env.CERIA_DB_PATH ?? 'data/cerialearn.sqlite')
const port = Number(process.env.PORT ?? 3000)
const server = createApp(db).listen(port, '127.0.0.1', () => {
  console.log('CeriaLearn API listening on port ' + port)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => db.close()))
}
