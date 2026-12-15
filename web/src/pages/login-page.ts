import type { Locator, Page } from '@playwright/test';
import type { Credentials } from '../data/users';

// Page object: one class per screen. It owns the locators and the actions;
// assertions stay in the tests so a reader sees what is being checked.
export class LoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByTestId('email');
    this.password = page.getByTestId('password');
    this.submit = page.getByTestId('login-submit');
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
