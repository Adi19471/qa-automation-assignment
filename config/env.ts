/**
 * The one place that reads environment variables.
 * Tests and page objects import `env` instead of touching process.env.
 *
 * Values come from (highest priority first): the shell, an optional .env file, the defaults below.
 */

loadDotEnvFile();

const SUPPORTED_BROWSERS = ['chromium', 'firefox', 'webkit'] as const;
export type BrowserName = (typeof SUPPORTED_BROWSERS)[number];

export const env = {
  baseUrl: process.env.BASE_URL ?? 'https://www.saucedemo.com',
  browser: readBrowser(),
  headless: process.env.HEADLESS?.toLowerCase() !== 'false',
  /** Public practice password shown on the saucedemo login page. Override it for another environment. */
  password: process.env.SAUCE_PASSWORD ?? 'secret_sauce',
  /** How long the performance_glitch_user test waits for the product list. */
  slowUserTimeoutMs: readPositiveInteger('SLOW_USER_TIMEOUT_MS', 15_000),
} as const;

function loadDotEnvFile(): void {
  try {
    // Does not overwrite variables that are already set in the shell.
    process.loadEnvFile();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    // No .env file: the defaults apply.
  }
}

function readBrowser(): BrowserName {
  const value = (process.env.BROWSER ?? 'chromium').trim().toLowerCase();
  const browser = SUPPORTED_BROWSERS.find((name) => name === value);
  if (!browser) {
    throw new Error(`Unsupported BROWSER "${value}". Use one of: ${SUPPORTED_BROWSERS.join(', ')}.`);
  }
  return browser;
}

function readPositiveInteger(name: string, defaultValue: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return defaultValue;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive whole number of milliseconds, got "${raw}".`);
  }
  return value;
}
