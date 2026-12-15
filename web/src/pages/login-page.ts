import type { Locator, Page } from '@playwright/test';
import type { Credentials } from '../data/users';

// Page object: one class per screen. It owns the locators and the actions;
// assertions stay in the tests so a reader sees what is being checked.
//
// Locator order: role > label > test id. Role and label locators find elements the way a
// user (or screen reader) does, so they also fail when accessibility breaks.
// Labels here read "Email address *" and "Password *", hence the regexes.
export class LoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByLabel(/^Email address/);
    this.password = page.getByLabel(/^Password/);
    this.submit = page.getByRole('button', { name: 'Login', exact: true });
    // Test id: the error box has no role (it should be role="alert") and its text is what we assert
    this.error = page.getByTestId('login-error');
  }

  async goto() {
    await this.page.goto('/auth/login');
  }

  async login(creds: Credentials) {
    await this.email.fill(creds.email);
    await this.password.fill(creds.password);
    await this.submit.click();
  }
}
