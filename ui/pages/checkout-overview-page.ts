import type { Locator, Page } from '@playwright/test';
import { toCents } from '../utils/money';

export interface OrderTotals {
  itemTotal: number;
  tax: number;
  total: number;
}

/** Checkout step two: "Overview", with the price summary. */
export class CheckoutOverviewPage {
  readonly itemNames: Locator;
  readonly itemTotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;

  constructor(page: Page) {
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemTotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
    this.finishButton = page.getByTestId('finish');
  }

  /** The price summary as shown on the page, in cents. */
  async getTotalsInCents(): Promise<OrderTotals> {
    return {
      itemTotal: toCents(await this.itemTotalLabel.innerText()),
      tax: toCents(await this.taxLabel.innerText()),
      total: toCents(await this.totalLabel.innerText()),
    };
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}
