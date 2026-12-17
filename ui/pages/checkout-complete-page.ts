import type { Locator, Page } from '@playwright/test';

export class CheckoutCompletePage {
  readonly heading: Locator;

  constructor(page: Page) {
    this.heading = page.getByTestId('complete-header');
  }
}
