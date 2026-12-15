import { test, expect } from '../../src/fixtures';
import { Page, ProductSchema } from '../../src/api/schemas';

// Feature: product search (UI side). Its API twin is tests/api/products.api.spec.ts.
test.describe('Search', { tag: ['@e2e', '@products'] }, () => {
  test.beforeEach(async ({ productsPage }) => {
    await productsPage.goto();
  });

  test('the results on screen are exactly what the API returned', async ({ page, productsPage }) => {
    // Start listening BEFORE the click, or the response can arrive before we wait for it.
    // Note the method: the UI doesn't send GET /products/search?q=..., it sends the newer HTTP
    // QUERY method with a JSON body. You only find that out by watching the traffic.
    const searchCall = page.waitForResponse(
      (res) => new URL(res.url()).pathname.endsWith('/products/search') && res.request().method() === 'QUERY',
    );
    await productsPage.search('pliers');
    const res = await searchCall;

    expect(res.status()).toBe(200);
    expect(res.request().postDataJSON()).toEqual({ q: 'pliers' }); // the UI sent what we typed
    const { data } = Page(ProductSchema).parse(await res.json());

    await expect(productsPage.searchTerm).toHaveText('pliers');
    await expect(productsPage.productNames).toHaveText(data.map((p) => p.name)); // same names, same order
  });

  test('an empty result from the API shows the "no results" message', async ({ page, productsPage }) => {
    // Mocking: the browser never reaches the real API for this call; we answer instead.
    // Lets you test states the real data can't easily produce (empty, error, slow).
    await page.route('**/products/search**', (route) =>
      route.fulfill({
        json: { current_page: 1, data: [], per_page: 9, total: 0, last_page: 1, from: null, to: null },
      }),
    );

    await productsPage.search('anything');

    await expect(productsPage.noResults).toBeVisible();
    await expect(productsPage.productNames).toHaveCount(0);
  });

  // Yours next: the API failing with 500 (what does the user see?), a slow API (spinner/skeleton),
  // clearing the search with search-reset brings the full list back.
});
