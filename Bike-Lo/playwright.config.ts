import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
// Fake API origin baked into the test build; every call to it is mocked in e2e/smoke.spec.ts.
export const API = 'http://api.e2e.test'

export default defineConfig({
  testDir: './e2e',
  // *.e2e.ts keeps these out of Vitest's default *.test/*.spec glob
  testMatch: '**/*.e2e.ts',
  outputDir: './e2e/.results',
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `VITE_API_URL=${API} npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
})
