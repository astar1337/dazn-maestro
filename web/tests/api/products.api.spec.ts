import { test, expect } from '../../src/fixtures';
import { Page, ProductSchema } from '../../src/api/schemas';

// Feature: product catalogue and search (API side). Its UI twin is tests/e2e/search.spec.ts.
test.describe('Products API', { tag: ['@api', '@products'] }, () => {
  test('the first page lists products in the documented shape', async ({ api }) => {
    const res = await api.products();

    await expect(res).toBeOK();
    await expect(res).toBeJson();
    const page = Page(ProductSchema).parse(await res.json());
    expect(page.current_page).toBe(1);
    expect(page.data.length).toBeGreaterThan(0);
    expect(page.data.length).toBeLessThanOrEqual(page.per_page);
    expect(page.total).toBeGreaterThanOrEqual(page.data.length);
  });

  test('search returns only products whose name matches', async ({ api }) => {
    const res = await api.searchProducts('pliers');

    await expect(res).toBeOK();
    await expect(res).toBeJson();
    const { data } = Page(ProductSchema).parse(await res.json());
    expect(data.length).toBeGreaterThan(0);
    for (const product of data) {
      expect.soft(product.name.toLowerCase(), `product ${product.id}`).toContain('pliers'); // soft: report every miss, not just the first
    }
  });

  test('an unknown product id returns 404', async ({ api }) => {
    const res = await api.product('01NOTAREALPRODUCTID0000000');

    expect(res.status()).toBe(404);
    await expect(res).toBeJson();
  });

  // Yours next: sort by price asc/desc, filter by category, page 2 differs from page 1,
  // a search with no hits returns an empty page (not an error).
});
