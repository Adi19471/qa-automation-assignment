/**
 * Prices are handled in whole cents so sums are exact:
 * 29.99 + 15.99 is 45.980000000000004 in floating point, but 2999 + 1599 is exactly 4598.
 */

/** Reads the first dollar amount in a text: "$29.99" → 2999, "Item total: $45.98" → 4598. */
export function toCents(text: string): number {
  const amount = /\$\s*([\d,]+(?:\.\d{1,2})?)/.exec(text)?.[1];
  if (amount === undefined) {
    throw new Error(`No dollar amount found in "${text}"`);
  }
  return Math.round(Number(amount.replaceAll(',', '')) * 100);
}

/** 4598 → "$45.98", for readable assertion messages. */
export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
