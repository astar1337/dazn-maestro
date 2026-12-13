import { defineConfig } from '@playwright/test';

// Env comes from env/<region>.env, exported by the caller:
//   set -a; source ../env/dazn-pl.env; set +a; npm test
export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['junit', { outputFile: '../reports/junit-api.xml' }]],
  use: {
    baseURL: process.env.API_BASE,
    extraHTTPHeaders: { Accept: 'application/json' },
  },
});
