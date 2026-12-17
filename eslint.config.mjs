import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default defineConfig(
  { ignores: ['node_modules/', 'test-results/', 'playwright-report/', 'blob-report/'] },
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommended],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // A Playwright call that is not awaited is a race condition waiting to happen.
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    files: ['ui/**/*.ts'],
    extends: [playwright.configs['flat/recommended']],
    rules: {
      // Enforce the "no fixed sleeps" rule and other timing anti-patterns.
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-force-option': 'error',
      // Page object methods named expect...() (e.g. inventoryPage.expectLoaded()) contain assertions.
      'playwright/expect-expect': ['warn', { assertFunctionPatterns: ['^expect[A-Z]'] }],
    },
  },
);
