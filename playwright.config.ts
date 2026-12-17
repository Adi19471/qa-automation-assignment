import { defineConfig } from '@playwright/test';
import { env } from './config/env';

export default defineConfig({
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // No retries: a flaky test should be visible and fixed, not hidden by a rerun.
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  outputDir: 'test-results',
  reporter: [['list'], ['html', { open: 'never' }]],

  projects: [
    {
      // Part 1: browser tests against the application under test.
      name: 'ui',
      testDir: './ui/tests',
      use: {
        baseURL: env.baseUrl,
        browserName: env.browser,
        headless: env.headless,
        // saucedemo marks its elements with data-test="...", so getByTestId() reads that attribute.
        testIdAttribute: 'data-test',
        // Full page, so values below the fold (e.g. checkout totals) are in the picture.
        screenshot: { mode: 'only-on-failure', fullPage: true },
        trace: 'retain-on-failure',
      },
    },
    {
      // Part 2: plain unit tests. No test here asks for a page, so no browser is started.
      name: 'data-compare',
      testDir: './data-compare/tests',
    },
  ],
});
