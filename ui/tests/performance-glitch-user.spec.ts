import { env } from '../../config/env';
import { test } from '../fixtures/pages';
import { PASSWORD, Users } from '../test-data/users';

test.describe('Slow user', () => {
  test('performance_glitch_user reaches the product list', async ({ loginPage, inventoryPage }) => {
    // Gives the whole test more time; the wait below is what actually handles the delay.
    test.slow();

    await loginPage.open();
    await loginPage.login(Users.performanceGlitch, PASSWORD);

    // This account is slow on purpose. There is no fixed sleep: the assertions poll for the
    // product list and continue as soon as it appears, giving up after slowUserTimeoutMs.
    await inventoryPage.expectLoaded({ timeout: env.slowUserTimeoutMs });
  });
});
