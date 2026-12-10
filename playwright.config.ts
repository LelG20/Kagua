import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  timeout: 90_000,
  use: { baseURL: 'http://localhost:3100', launchOptions: { executablePath: process.env.PW_CHROMIUM } },
  webServer: { command: 'npm run start -- -p 3100', url: 'http://localhost:3100', reuseExistingServer: true, timeout: 60_000 },
});
