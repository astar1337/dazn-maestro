import { test as base, expect as baseExpect, type APIResponse } from '@playwright/test';
import { ToolshopApi } from './api/toolshop-api';
import { UserSchema } from './api/schemas';
import { buildCustomer, users, type NewCustomer } from './data/users';
import { LoginPage } from './pages/login-page';
import { ProductsPage } from './pages/products-page';
import { API_URL } from './env';

// Custom matcher: `await expect(res).toBeJson()` checks the content-type header, so every
// API test asserts it unconditionally in one line instead of copy-pasting header code.
export const expect = baseExpect.extend({
  async toBeJson(res: APIResponse) {
    const contentType = res.headers()['content-type'] ?? '(none)';
    const pass = contentType.includes('application/json');
    return {
      pass,
      name: 'toBeJson',
      message: () =>
        `${this.utils.matcherHint('toBeJson', undefined, undefined, { isNot: this.isNot })}\n\n` +
        `${res.url()} (${res.status()})\ncontent-type: ${this.isNot ? 'not ' : ''}application/json\nReceived: ${contentType}`,
    };
  },
});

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
  // Accept: JSON, or Laravel may answer errors (404, 405) with an HTML page.
  api: async ({ playwright }, use) => {
    const ctx = await playwright.request.newContext({
      baseURL: API_URL,
      extraHTTPHeaders: { Accept: 'application/json' },
    });
    await use(new ToolshopApi(ctx));
    await ctx.dispose();
  },

  // A customer registered by API just for this test, deleted again afterwards.
  newCustomer: async ({ api }, use) => {
    const customer = buildCustomer();
    const res = await api.register(customer);
    expect(res.status(), `register ${customer.email}: ${await res.text()}`).toBe(201);
    const { id } = UserSchema.parse(await res.json());

    await use(customer);

    // Teardown runs even when the test failed. Only an admin may delete users.
    const adminToken = await api.tokenFor(users.admin);
    const del = await api.deleteUser(adminToken, id);
    expect(del.status(), `delete test user ${customer.email}: ${await del.text()}`).toBe(204);
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  productsPage: async ({ page }, use) => use(new ProductsPage(page)),
});
