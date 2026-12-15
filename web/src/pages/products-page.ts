import type { Locator, Page } from '@playwright/test';

// The home page: product grid, search box, filters.
export class ProductsPage {
  readonly searchBox: Locator;
  readonly searchSubmit: Locator;
  readonly searchTerm: Locator;
  readonly productNames: Locator;
  readonly noResults: Locator;

  constructor(private readonly page: Page) {
    this.searchBox = page.getByTestId('search-query');
    this.searchSubmit = page.getByTestId('search-submit');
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
