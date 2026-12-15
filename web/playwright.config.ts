import { defineConfig, devices } from '@playwright/test';
import { API_URL, WEB_URL } from './src/env';

const CI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0, // a retry that passes is reported as "flaky", not hidden
  workers: CI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['allure-playwright', { resultsDir: 'allure-results' }],
  ],
  use: {
    testIdAttribute: 'data-test', // Toolshop marks elements with data-test="...": page.getByTestId('email')
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    // Pure HTTP: no browser starts, so these run in milliseconds.
    { name: 'api', testDir: './tests/api', use: { baseURL: API_URL } },

    // Logs in once by API and saves the browser state the e2e tests reuse.
    { name: 'setup', testDir: './tests/setup', testMatch: /.*\.setup\.ts/ },

    {
      name: 'e2e',
      testDir: './tests/e2e',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], baseURL: WEB_URL },
    },
    // Later: copy the e2e project for 'firefox' and 'webkit' (devices['Desktop Firefox'], devices['Desktop Safari']).
  ],
});
