/* eslint-disable playwright/no-conditional-in-test, playwright/no-conditional-expect --
   One data-driven test covers both a successful login and the error cases, so the
   expected result of each case decides which assertions run. */
import { expect, test } from '../fixtures/pages';
import { loginCases } from '../test-data/login-cases';

test.describe('Login', () => {
  for (const { title, username, password, expectedError } of loginCases) {
    test(title, async ({ loginPage, inventoryPage }) => {
      await loginPage.open();
      await loginPage.login(username, password);

      if (expectedError) {
        await expect(loginPage.errorMessage).toHaveText(expectedError);
        await expect(loginPage.loginButton, 'the user should stay on the login page').toBeVisible();
      } else {
        await inventoryPage.expectLoaded();
      }
    });
  }
});
