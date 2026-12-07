import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = 'http://127.0.0.1:' + (env.PORT || '3000')
  return {
    publicDir: false,
    server: { proxy: { '/api': backend, '/media': backend } },
  }
})
