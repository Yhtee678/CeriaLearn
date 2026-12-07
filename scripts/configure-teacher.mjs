import { randomBytes, scryptSync } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { stdin } from 'node:process'

const origin = new URL(process.argv[2])
if (origin.origin !== process.argv[2] || (origin.protocol !== 'https:' &&
    (origin.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)))) {
  throw new Error('The teacher origin must be HTTPS or localhost HTTP.')
}

let pin = ''
for await (const input of stdin.setEncoding('utf8')) pin += input
pin = pin.replace(/\r?\n$/, '')
if (!/^\d{6}$/.test(pin)) throw new Error('Enter exactly six ASCII digits.')
const salt = randomBytes(16)
const hash = scryptSync(pin, salt, 64)
const settings = [
  'PORT=3000',
  'CERIA_DB_PATH=data/cerialearn.sqlite',
  'CERIA_ORIGIN=' + origin.origin,
  'CERIA_PIN_HASH=' + salt.toString('hex') + ':' + hash.toString('hex'),
  'CERIA_CSRF_SECRET=' + randomBytes(32).toString('hex'),
]
writeFileSync('.env', settings.join('\n') + '\n', { flag: 'wx', mode: 0o600 })
