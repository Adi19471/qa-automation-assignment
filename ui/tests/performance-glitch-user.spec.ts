import { env } from '../../config/env';
import { test } from '../fixtures/pages';
import { PASSWORD, Users } from '../test-data/users';

test.describe('Slow user', () => {
  test('performance_glitch_user reaches the product list', async ({ loginPage, inventoryPage }) => {
    // Known to be slow: give the whole test three times the normal timeout.
    test.slow();

    await loginPage.open();
    await loginPage.login(Users.performanceGlitch, PASSWORD);

    // After login this account freezes the page for about 5 seconds. There is no fixed sleep:
    // Playwright's actions and assertions wait for the page, and expectLoaded() keeps checking
    // until the product list is shown. The longer timeout is headroom for slower machines.
    await inventoryPage.expectLoaded({ timeout: env.slowUserTimeoutMs });
  });
});
