import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL: 'http://127.0.0.1:3100', channel: 'msedge', launchOptions: { args: ['--mute-audio'] }, trace: 'retain-on-failure' },
  webServer: {
    command: 'node --import tsx tests/e2e-server.ts',
    url: 'http://127.0.0.1:3100',
    timeout: 20000,
  },
})
