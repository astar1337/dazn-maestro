// Lint rules that catch real Playwright mistakes: a missing `await`, `waitForTimeout`,
// `test.only` left in, `page.$` instead of locators, assertions without `expect`.
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default tseslint.config(
  { ignores: ['node_modules/', 'playwright-report/', 'test-results/', 'allure-results/', '.toolshop/', '.auth/'] },
  ...tseslint.configs.recommended,
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/missing-playwright-await': 'error',
      'playwright/prefer-web-first-assertions': 'error',
      'playwright/no-skipped-test': 'warn',
    },
    settings: {
      // our `test`/`expect` come from src/fixtures.ts, not straight from @playwright/test
      playwright: { globalAliases: { test: ['setup'] } },
    },
  },
  // Setup steps prepare state; their checks live inside the helpers they call (api.tokenFor).
  { files: ['tests/setup/**/*.ts'], rules: { 'playwright/expect-expect': 'off' } },
);
