import { expect, type Locator, type Page } from '@playwright/test';
import { toCents } from '../utils/money';
import { Header } from './components/header';

/** Options of the sort dropdown: the option value and the label the page shows once it is applied. */
export const SortOrder = {
  nameAToZ: { value: 'az', label: 'Name (A to Z)' },
  nameZToA: { value: 'za', label: 'Name (Z to A)' },
  priceLowToHigh: { value: 'lohi', label: 'Price (low to high)' },
  priceHighToLow: { value: 'hilo', label: 'Price (high to low)' },
} as const;
export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder];

/** The product list ("Products") shown after login. */
export class InventoryPage {
  readonly header: Header;
  readonly title: Locator;
  readonly products: Locator;
  readonly productPrices: Locator;
  readonly sortDropdown: Locator;
  readonly activeSortOrder: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.title = page.getByTestId('title');
    this.products = page.getByTestId('inventory-item');
    this.productPrices = page.getByTestId('inventory-item-price');
    this.sortDropdown = page.getByTestId('product-sort-container');
    this.activeSortOrder = page.getByTestId('active-option');
  }

  /** Waits until the product list is shown. A slow account can pass a longer timeout. */
  async expectLoaded({ timeout }: { timeout?: number } = {}): Promise<void> {
    await expect(this.page, 'should be on the product list page').toHaveURL(/\/inventory\.html$/, { timeout });
    await expect(this.title).toHaveText('Products', { timeout });
    await expect(this.products.first(), 'at least one product should be listed').toBeVisible({ timeout });
  }

  async sortBy(order: SortOrder): Promise<void> {
    await this.sortDropdown.selectOption(order.value);
    // The label and the list are re-rendered together, so once the label shows the new
    // order the list has been re-sorted too.
    await expect(this.activeSortOrder).toHaveText(order.label);
  }

  /** Prices of all listed products, top to bottom, in cents. */
  async getPricesInCents(): Promise<number[]> {
    const prices = await this.productPrices.allTextContents();
    return prices.map(toCents);
  }

  async getPriceInCents(productName: string): Promise<number> {
    return toCents(await this.product(productName).getByTestId('inventory-item-price').innerText());
  }

  async addToCart(productName: string): Promise<void> {
    const product = this.product(productName);
    await product.getByRole('button', { name: 'Add to cart' }).click();
    // The button turns into "Remove" once the product is in the cart.
    await expect(product.getByRole('button', { name: 'Remove' })).toBeVisible();
  }

  /** The product card whose name is exactly `productName`. */
  private product(productName: string): Locator {
    return this.products.filter({
      has: this.page.getByTestId('inventory-item-name').getByText(productName, { exact: true }),
    });
  }
}
