import { test as base, expect } from '@playwright/test';
import { ToolshopApi } from './api/toolshop-api';
import { buildCustomer, type NewCustomer } from './data/users';
import { LoginPage } from './pages/login-page';
import { ProductsPage } from './pages/products-page';
import { API_URL } from './env';

// Fixtures: what a test asks for by name in its arguments. Playwright builds each one
// only when a test uses it, and runs the code after `use()` as teardown.
//
//   test('...', async ({ api, newCustomer, loginPage }) => { ... })
type Fixtures = {
  api: ToolshopApi;
  newCustomer: NewCustomer;
  loginPage: LoginPage;
  productsPage: ProductsPage;
};

export const test = base.extend<Fixtures>({
  // Its own request context pointed at the API, so e2e tests (baseURL = the UI) can call it too.
  api: async ({ playwright }, use) => {
    const ctx = await playwright.request.newContext({ baseURL: API_URL });
    await use(new ToolshopApi(ctx));
    await ctx.dispose();
  },

  // A customer registered by API just for this test.
  newCustomer: async ({ api }, use) => {
    const customer = buildCustomer();
    const res = await api.register(customer);
    expect(res.status(), `register ${customer.email}: ${await res.text()}`).toBe(201);
    await use(customer);
    // No cleanup: CI starts from a fresh database. Exercise: delete it as admin (DELETE /users/{id}).
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  productsPage: async ({ page }, use) => use(new ProductsPage(page)),
});

export { expect };
