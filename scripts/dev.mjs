import { spawn } from 'node:child_process'

const children = [
  spawn(process.execPath, ['--env-file-if-exists=.env', '--import', 'tsx', 'server/index.ts'], { stdio: 'inherit' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { stdio: 'inherit' }),
]
let stopping = false

function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of children) if (child.exitCode === null && !child.killed) child.kill()
}
for (const child of children) {
  child.once('exit', code => stop(code ?? 1))
  child.once('error', error => { console.error(error.message); stop(1) })
}
process.once('SIGINT', () => stop(0))
process.once('SIGTERM', () => stop(0))
