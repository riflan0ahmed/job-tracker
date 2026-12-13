import { defineConfig, devices } from '@playwright/test';

const port = 4173;

export default defineConfig({
  testDir: './e2e',
  // `.e2e.ts`, not `.spec.ts`, so Vitest doesn't pick these files up.
  testMatch: '**/*.e2e.ts',
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Test the production build, as it would be deployed.
  webServer: {
    command: `npm run build && npm run serve -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    // Always start a fresh server; --strictPort fails if the port is taken.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
