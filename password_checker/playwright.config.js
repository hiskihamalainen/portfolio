import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'test/e2e',
  webServer: { command: 'node server.mjs', url: 'http://localhost:3000' },
  use: {
    baseURL: 'http://localhost:3000',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
});
