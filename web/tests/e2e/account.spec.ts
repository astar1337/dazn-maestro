import { test, expect } from '../../src/fixtures';
import { AUTH_FILE } from '../../src/env';

// Starts already signed in: the 'setup' project logged in by API and saved this state.
test.use({ storageState: AUTH_FILE.customer });

test.describe('My account (signed in)', { tag: ['@e2e', '@account'] }, () => {
  test('opens straight into My account without the login form', async ({ page }) => {
    await page.goto('/account');

    await expect(page.getByRole('heading', { level: 1, name: 'My account' })).toBeVisible();
    await expect(page.getByTestId('nav-menu')).toBeVisible(); // the signed-in user menu
  });

  // Yours next: profile page shows the API's /users/me data, favourites, invoices.
});
