import { expect, test } from '../fixtures/pages';
import { SortOrder } from '../pages/inventory-page';

test.describe('Sorting', () => {
  test('sorting by price (low to high) lists the prices in ascending order', async ({
    loggedInInventoryPage: inventoryPage,
  }) => {
    await inventoryPage.sortBy(SortOrder.priceLowToHigh);

    const prices = await inventoryPage.getPricesInCents();
    const pricesInAscendingOrder = [...prices].sort((a, b) => a - b);

    // An empty or one-item list is always "sorted", which would prove nothing.
    expect(prices.length, 'several products are needed to check the order').toBeGreaterThan(1);
    expect(prices, 'prices (in cents) should be in ascending order').toEqual(pricesInAscendingOrder);
  });
});
