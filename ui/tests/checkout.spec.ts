import { expect, test } from '../fixtures/pages';
import type { Customer } from '../pages/checkout-information-page';
import { formatCents, sum } from '../utils/money';

const PRODUCTS_TO_BUY = ['Sauce Labs Backpack', 'Sauce Labs Bolt T-Shirt'];
const CUSTOMER: Customer = { firstName: 'Test', lastName: 'Buyer', postalCode: '560001' };

test.describe('Checkout', () => {
  test('overview totals match the prices of the two products added', async ({
    loggedInInventoryPage: inventoryPage,
    cartPage,
    checkoutInformationPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    const addedPrices: number[] = [];

    await test.step('add two products to the cart', async () => {
      for (const productName of PRODUCTS_TO_BUY) {
        addedPrices.push(await inventoryPage.getPriceInCents(productName));
        await inventoryPage.addToCart(productName);
      }
      await expect(inventoryPage.header.cartBadge).toHaveText(String(PRODUCTS_TO_BUY.length));
    });

    await test.step('check out with a name and postcode', async () => {
      await inventoryPage.header.openCart();
      await expect(cartPage.itemNames).toHaveText(PRODUCTS_TO_BUY);
      await cartPage.checkout();
      await checkoutInformationPage.submit(CUSTOMER);
    });

    await test.step('item total and total on the overview are correct', async () => {
      await expect(checkoutOverviewPage.itemNames).toHaveText(PRODUCTS_TO_BUY);
      const { itemTotal, tax, total } = await checkoutOverviewPage.getTotalsInCents();

      expect(itemTotal, `item total should be ${addedPrices.map(formatCents).join(' + ')} (in cents)`).toBe(
        sum(addedPrices),
      );
      expect(total, `total should be item total ${formatCents(itemTotal)} + tax ${formatCents(tax)} (in cents)`).toBe(
        itemTotal + tax,
      );
    });

    await test.step('finish the order', async () => {
      await checkoutOverviewPage.finish();
      await expect(checkoutCompletePage.heading).toHaveText('Thank you for your order!');
    });
  });
});
