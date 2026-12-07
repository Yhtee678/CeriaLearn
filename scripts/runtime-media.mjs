import { createHash } from 'node:crypto'
import { copyFileSync, constants, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import manifest from './runtime-media-manifest.json' with { type: 'json' }

export const mediaDirectory = () => resolve(process.env.CERIA_MEDIA_PATH || 'public/assets')

function verifiedFiles(directory) {
  return manifest.map(({ path, bytes, sha256 }) => {
    if (!/^public\/assets\/(?:[\w-]+\/)*[\w-]+\.[a-z0-9]+$/.test(path)) {
      throw new Error('Invalid runtime asset path in manifest')
    }
    const file = path.slice('public/assets/'.length)
    const absolute = resolve(directory, file)
    if (!existsSync(absolute)) throw new Error('Missing runtime media: ' + file)
    const data = readFileSync(absolute)
    if (data.length !== bytes || createHash('sha256').update(data).digest('hex') !== sha256) {
      throw new Error('Runtime media integrity check failed: ' + file)
    }
    return { file, absolute }
  })
}

export function validateMedia() {
  return verifiedFiles(mediaDirectory()).length
}

export function importMedia(source) {
  const target = mediaDirectory()
  for (const { file, absolute } of verifiedFiles(resolve(source, 'public/assets'))) {
    const destination = resolve(target, file)
    if (existsSync(destination)) continue
    mkdirSync(dirname(destination), { recursive: true })
    copyFileSync(absolute, destination, constants.COPYFILE_EXCL)
  }
  return validateMedia()
}
