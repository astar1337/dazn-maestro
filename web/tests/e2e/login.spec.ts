import { test, expect } from '../../src/fixtures';
import { users } from '../../src/data/users';

// Feature: authentication (UI side). Its API twin is tests/api/auth.api.spec.ts.
// These tests start signed OUT, so they do not load the saved storage state.
test.describe('Login', { tag: ['@e2e', '@auth'] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('a customer signs in and lands on My account', async ({ page, loginPage }) => {
    await loginPage.login(users.customer);

    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole('heading', { level: 1, name: 'My account' })).toBeVisible();
  });

  test('a wrong password shows an error and keeps you on the login page', async ({ page, loginPage, newCustomer }) => {
    // Hybrid: the user is created by API (fast, isolated), the behaviour is checked in the UI.
    await loginPage.login({ email: newCustomer.email, password: 'Wrong-password-1!' });

    await expect(loginPage.error).toBeVisible();
    await expect(loginPage.error).toContainText('Invalid email or password');
    await expect(page).toHaveURL(/\/auth\/login$/);
  });
});
