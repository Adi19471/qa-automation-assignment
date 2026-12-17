# QA Automation Assignment – Playwright + TypeScript

- **Part 1:** UI tests for [saucedemo.com](https://www.saucedemo.com) using Playwright Test and Page Objects.
- **Part 2:** `compareRecords(expected, actual, key)`, a browser-free comparison of two record lists (loaded from CSV), with unit tests.

| Scenario | Test file |
| --- | --- |
| 1. Login, data-driven (3 users) | [`ui/tests/login.spec.ts`](ui/tests/login.spec.ts) + data in [`ui/test-data/login-cases.ts`](ui/test-data/login-cases.ts) |
| 2. Sorting by price is correct | [`ui/tests/sorting.spec.ts`](ui/tests/sorting.spec.ts) |
| 3. Checkout totals | [`ui/tests/checkout.spec.ts`](ui/tests/checkout.spec.ts) |
| 4. Slow user (`performance_glitch_user`) | [`ui/tests/performance-glitch-user.spec.ts`](ui/tests/performance-glitch-user.spec.ts) |
| Part 2: `compareRecords` | [`data-compare/src/compare-records.ts`](data-compare/src/compare-records.ts), tests in [`data-compare/tests/`](data-compare/tests) |

---

## Install and run

**Requirements:** [Node.js](https://nodejs.org) 20.12 or newer (22 LTS recommended) and Git. Clone the repository and run the commands from its folder.

### Part 1 – UI tests (3 commands)

```bash
npm ci                              # install the exact dependency versions from package-lock.json
npx playwright install chromium     # download the browser Playwright drives
npm run test:ui                     # run the 6 UI tests (headless)
```

### Part 2 – Data comparison (3 commands)

```bash
npm ci                              # (skip if already done for Part 1)
npm run compare                     # compare data-compare/data/expected.csv with actual.csv and print the report
npm run test:data                   # run the 29 unit tests (no browser needed)
```

### Other useful commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs both parts |
| `npm run report` | Opens the HTML report of the last run (failure screenshots and traces are attached there) |
| `npx playwright test --project=ui --headed` | Runs the UI tests in a visible browser |
| `npx playwright test --project=ui performance --repeat-each=10` | Runs the slow-user test 10 times to check that it is stable |
| `npm run compare -- <expected.csv> <actual.csv> [keyColumn]` | Compares your own CSV files (`--json` prints the returned data instead of the report) |
| `npm run lint` / `npm run typecheck` | ESLint (including Playwright rules) / TypeScript type check |

### Configuration

Nothing is hard-coded in the tests. [`config/env.ts`](config/env.ts) is the only file that reads settings. Each value comes from the shell first, then from an optional `.env` file (copy [`.env.example`](.env.example)), then from the default:

| Variable | Default | Purpose |
| --- | --- | --- |
| `BASE_URL` | `https://www.saucedemo.com` | Application under test |
| `BROWSER` | `chromium` | `chromium`, `firefox` or `webkit` (install that browser with `npx playwright install <name>`) |
| `HEADLESS` | `true` | `false` shows the browser |
| `SLOW_USER_TIMEOUT_MS` | `15000` | How long the slow-user test may wait for the product list |
| `SAUCE_PASSWORD` | `secret_sauce` | The public practice password shown on the login page |

```bash
BROWSER=firefox npm run test:ui                   # macOS / Linux
$env:BROWSER="firefox"; npm run test:ui           # Windows PowerShell
```

### When a test fails

The console shows the assertion message with the expected and received values, for example:

```
Error: total should be item total $45.98 + tax $3.68 (in cents)
Expected: 4598
Received: 4966
```

Playwright also saves a **full-page screenshot** and a **trace** in `test-results/<test-name>/` and attaches both to the HTML report (`npm run report`). Open a trace with `npx playwright show-trace <path-to-trace.zip>` to step through the failed run.

---

## Folder structure and why

```
.
├── config/
│   └── env.ts                 # the only place that reads environment variables (base URL, browser, ...)
├── playwright.config.ts       # runner settings; two projects: "ui" (browser) and "data-compare" (no browser)
├── ui/                        # ── Part 1 ──
│   ├── pages/                 # Page Objects: one class per screen, owns that screen's locators and actions
│   │   └── components/        #   parts shared by several screens (the header with the cart badge)
│   ├── fixtures/pages.ts      # extends Playwright's `test` so a test asks for page objects by name
│   ├── test-data/             # users, expected error messages, login cases (the data source for scenario 1)
│   ├── utils/money.ts         # "$29.99" → 2999 cents, so price sums are exact
│   └── tests/                 # one spec per scenario: only steps and assertions, no selectors
├── data-compare/              # ── Part 2 ──
│   ├── src/                   # compareRecords (logic), csv-loader, format-report, cli
│   ├── data/                  # expected.csv and actual.csv (sample data from the brief)
│   └── tests/                 # unit tests for every rule and edge case
└── .github/workflows/tests.yml  # CI: lint, type check, both parts, uploads report and screenshots
```

- **Two parts, two top-level folders.** Each part keeps its own code, data and tests, so you can read or run either part on its own. One `package.json` and one Playwright config keep setup to a single `npm ci`.
- **Tests → page objects → locators.** Specs never contain a selector. If a screen changes, only its page object changes.
- **Fixtures** create the page objects and the logged-in starting point (`loggedInInventoryPage`), so specs have no repeated setup code.
- **Test data is separate from test logic.** Adding a login scenario means adding one row to `login-cases.ts`.
- **Part 2 keeps logic, I/O and presentation apart.** `compareRecords` only returns data. `csv-loader` reads files, and `format-report` and `cli` turn the result into text. Each part can be tested on its own.

---

## Locator strategy

Locators use the `data-test` attributes that saucedemo puts on its elements (`getByTestId`, with `testIdAttribute: 'data-test'` in the config). These attributes exist for automation, so they don't change when the styling, layout or wording changes. Inside a product card, the Add to cart / Remove button is located by its accessible role and name, scoped to that card, so the right product's button is clicked without a product-specific id.

## Wait strategy

- **No fixed sleeps anywhere.** There is no `waitForTimeout` and no `setTimeout`. ESLint enforces this (`playwright/no-wait-for-timeout` is an error), and it also flags un-awaited promises.
- **Actions auto-wait.** Playwright waits for an element to be visible, enabled and stable before clicking or filling it.
- **Web-first assertions.** `expect(locator).toHaveText(...)`, `toBeVisible()` and `toHaveURL()` retry until the condition holds or the timeout ends.
- **Each action waits for its visible result,** never for a fixed time:
  - `addToCart()` waits until the button turns into "Remove".
  - `sortBy()` waits until the sort label shows the chosen order. The label and the list re-render together.
  - Page changes are confirmed by URL and page content (`expectLoaded()`).
- **Slow user.** I measured `performance_glitch_user`: after login the site freezes the page for about 5 s (a call into the page takes ~5 s to answer). Playwright's auto-waiting covers the freeze. The test then checks for the product list with a longer, configurable timeout (`SLOW_USER_TIMEOUT_MS`) as headroom for slower machines, and `test.slow()` raises the test's overall time limit. The test continues as soon as the list is shown, so it never waits longer than necessary.
- **Independent tests.** Every test gets a fresh browser context (no shared cookies or cart) and logs in itself, so tests can run alone, in any order and in parallel. Retries are off on purpose, so flakiness can't hide behind a rerun.

---

## Part 2 – Expected result for the sample data

`npm run compare` prints:

```
Comparing data-compare/data/expected.csv with data-compare/data/actual.csv on "policy_id"

Missing (in expected, not in actual): 1
  - P1004
Unexpected (in actual, not in expected): 1
  - P1006
Mismatched fields: 2
  - P1003 premium: expected "980.00", actual "890.00"
  - P1005 status: expected "Active", actual "Cancelled"
```

`compareRecords` returns this data (`npm run compare -- --json`):

```json
{
  "missing": ["P1004"],
  "unexpected": ["P1006"],
  "mismatched": [
    { "key": "P1003", "field": "premium", "expected": "980.00", "actual": "890.00" },
    { "key": "P1005", "field": "status", "expected": "Active", "actual": "Cancelled" }
  ]
}
```

Why each row is, or is not, a difference:

| policy_id | Reported? | Reason |
| --- | --- | --- |
| P1001 | No | `1500.00` vs `1500` are the same number. `Active` vs `active` differ only in case. Its position in the file differs, but row order does not matter. |
| P1002 | No | `Ravi Kumar` vs `ravi kumar` differ only in case. `2200.50` vs `2200.5` are the same number. |
| P1003 | **Mismatched: premium** | `980.00` vs `890.00` are different numbers (digits swapped). The other fields match. |
| P1004 | **Missing** | Present in expected, absent from actual. |
| P1005 | **Mismatched: status** | `Active` vs `Cancelled` is a real text difference. Holder and premium match. |
| P1006 | **Unexpected** | Present in actual, absent from expected. |

The comparison rules:
- **Row order:** rows are matched by key through a lookup map, and the result lists are sorted by key. Shuffled input gives an identical result.
- **Text:** compared trimmed and case-insensitive.
- **Plain numbers:** compared by value.
- **Duplicate key:** throws `DuplicateKeyError`, e.g. `Duplicate key "P1001" in expected records (rows 1 and 3).`
- **Empty key value:** throws `MissingKeyError`, naming the row and column.
- **No printing:** the function never prints. It only returns data.

---

## Assumptions

**Part 1**
- *"A wrong password"* means `standard_user` with an incorrect password.
- *"Add any two products"*: the test uses two fixed products (Backpack, Bolt T-Shirt) so every run is the same. Their prices are **read from the page**, not hard-coded.
- *"Complete checkout"*: the totals are asserted on the overview page. The test then clicks Finish and checks the confirmation message, so the order really completes.
- Money is compared in **whole cents** (`$29.99` → `2999`). In floating point, 29.99 + 15.99 is 45.980000000000004.
- The sorting test also checks that more than one price was read, because an empty list is "sorted" and would prove nothing.

**Part 2**
- The solution is in TypeScript to match Part 1, so the function is named `compareRecords` (camelCase is the TypeScript convention for `compare_records`).
- A **plain number** is digits with an optional sign and decimal part (`1500`, `-3`, `2200.50`, `.5`). Values like `1,500`, `$1500` or `1e3` are compared as text.
- Only *leading and trailing* spaces are ignored, so `Ravi  Kumar` (two spaces) ≠ `Ravi Kumar`.
- An empty value is **not** equal to `0`. (`Number("")` is `0` in JavaScript, and the code avoids that trap on purpose.)
- **Key values follow the text rule:** ` p1001 ` matches `P1001`, and two keys that differ only in case or spaces count as duplicates. Results show the key as written in the input.
- If a column exists in only one of two matching rows, the missing value counts as empty.
- Row numbers in error messages are 1-based data rows (the CSV header is not counted).
- Mismatches are listed per field, so a row with two wrong fields gives two entries.

---

## Verification done

| Check | Result |
| --- | --- |
| `npm run lint`, `npm run typecheck` | Clean |
| Full suite (`npm test`) | 35 passed (6 UI + 29 unit) |
| Slow-user test `--repeat-each=20 --workers=4` | 20/20 passed |
| UI suite `--repeat-each=5 --workers=4` | 30/30 passed |
| Each UI test run alone, and the suite with `--workers=1` | All passed |
| Sorting and checkout run as the buggy `problem_user` / `error_user` | Both failed as they should |
| Sabotaged assertions (sort high→low, wrong total formula, wrong error text) | Each failed with a clear message and a screenshot |
| Each comparison rule deliberately broken in the code (case, numbers, trimming, duplicates) | Unit tests failed every time |

Verified on Chromium. Firefox and WebKit can be selected with `BROWSER` but were not run for this submission.

## What I would improve with more time

- **Faster setup:** log in once and reuse the session (`storageState`) for tests that are not about login.
- **More browsers:** run Chromium, Firefox and WebKit as a CI matrix.
- **Known-bug checks:** cover saucedemo's deliberately broken users (`problem_user`, `error_user`, `visual_user`) as tests marked as expected failures.
- **Less noise:** block the site's third-party error-reporting calls (`backtrace.io`) during tests to cut noise and time.
- **Unit tests for `ui/utils/money.ts`**, and tags such as `@smoke` to run a quick subset.
- **Part 2:**
  - configurable rules (per-column numeric tolerance, currency strings, column name mapping)
  - a report of columns present in only one file
  - streaming for very large files
  - JSON/CSV report files for CI

## Use of AI tools

I used **Claude Code** (Anthropic's AI coding assistant) for this assignment. It:
- drafted the project structure, page objects, tests, the `compareRecords` function and this README from the assignment brief;
- ran the test suites and the reliability checks in [Verification done](#verification-done) against the live site;
- investigated why `performance_glitch_user` is slow (measured the page freeze described above).

I reviewed the code and the decisions, and I can walk through and change any part of it.
