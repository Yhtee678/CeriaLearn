import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { importMedia, validateMedia } from './runtime-media.mjs'

try {
  if (process.versions.node.split('.')[0] !== '24') throw new Error('Use Node.js 24.x and run npm ci.')
  if (!existsSync('node_modules/vite/bin/vite.js')) throw new Error('Dependencies are missing. Run npm ci.')
  if (existsSync('.env')) loadEnvFile()
  const source = process.argv[2]
  const count = source ? importMedia(source) : validateMedia()
  console.log('Validated ' + count + ' runtime assets.')
  const { CERIA_ORIGIN: origin, CERIA_PIN_HASH: pinHash, CERIA_CSRF_SECRET: csrf, PORT: port } = process.env
  if (port && (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)) {
    throw new Error('PORT must be an integer from 1 to 65535.')
  }
  if (!origin || !pinHash || !csrf) {
    throw new Error('Teacher configuration is incomplete. Configure .env with your own PIN using the README instructions.')
  }
  const url = new URL(origin)
  if (url.origin !== origin || (url.protocol !== 'https:' &&
      (url.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) ||
      !/^[\da-f]{32}:[\da-f]{128}$/i.test(pinHash) || !/^[\da-f]{64,}$/i.test(csrf)) {
    throw new Error('Teacher configuration is invalid. Check the origin and credential formats in .env.example.')
  }
  console.log('Configuration validated. Run npm run dev.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
