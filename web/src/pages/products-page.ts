import type { Locator, Page } from '@playwright/test';

// The home page: product grid, search box, filters.
export class ProductsPage {
  readonly searchBox: Locator;
  readonly searchSubmit: Locator;
  readonly searchTerm: Locator;
  readonly productNames: Locator;
  readonly noResults: Locator;

  constructor(private readonly page: Page) {
    this.searchBox = page.getByRole('textbox', { name: 'Search' });
    this.searchSubmit = page.getByRole('button', { name: 'Search', exact: true });
    // Test ids below: these are plain text containers with no role or label of their own
    this.searchTerm = page.getByTestId('search-term');
    this.productNames = page.getByTestId('product-name');
    this.noResults = page.getByTestId('no-results');
  }

  async goto() {
    await this.page.goto('/');
  }

  async search(text: string) {
    await this.searchBox.fill(text);
    await this.searchSubmit.click();
  }
}
