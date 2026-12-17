/**
 * compareRecords(expected, actual, key)
 *
 * Rules:
 * - Row order does not matter: rows are matched by the value in the key column.
 * - Text ignores leading/trailing spaces and letter case ("Active" equals " active ").
 * - Plain numbers are compared as numbers ("1500" equals "1500.00").
 * - A duplicate key in either list throws a DuplicateKeyError that names the key.
 * - Nothing is printed: the result is returned as data. See format-report.ts for a readable report.
 */

export type FieldValue = string | number | null | undefined;
export type DataRecord = Readonly<Record<string, FieldValue>>;

export interface FieldMismatch {
  key: string;
  field: string;
  expected: FieldValue;
  actual: FieldValue;
}

export interface ComparisonResult {
  /** Keys present in expected but not in actual. */
  missing: string[];
  /** Keys present in actual but not in expected. */
  unexpected: string[];
  /** One entry per differing field, for keys present in both lists. */
  mismatched: FieldMismatch[];
}

type Source = 'expected' | 'actual';

export class DuplicateKeyError extends Error {
  constructor(
    readonly key: string,
    readonly source: Source,
    firstRow: number,
    duplicateRow: number,
  ) {
    super(`Duplicate key "${key}" in ${source} records (rows ${firstRow} and ${duplicateRow}).`);
    this.name = 'DuplicateKeyError';
  }
}

export class MissingKeyError extends Error {
  constructor(
    readonly keyField: string,
    readonly source: Source,
    row: number,
  ) {
    super(`Row ${row} of ${source} records has no value in key column "${keyField}".`);
    this.name = 'MissingKeyError';
  }
}

export function compareRecords(
  expected: readonly DataRecord[],
  actual: readonly DataRecord[],
  key: string,
): ComparisonResult {
  const expectedByKey = indexByKey(expected, key, 'expected');
  const actualByKey = indexByKey(actual, key, 'actual');

  const missing: string[] = [];
  const mismatched: FieldMismatch[] = [];
  for (const [matchKey, expectedRow] of expectedByKey) {
    const actualRow = actualByKey.get(matchKey);
    if (actualRow) {
      mismatched.push(...compareFields(expectedRow, actualRow, key));
    } else {
      missing.push(expectedRow.key);
    }
  }

  const unexpected = [...actualByKey]
    .filter(([matchKey]) => !expectedByKey.has(matchKey))
    .map(([, actualRow]) => actualRow.key);

  // Sorted output, so the result is the same whatever order the rows arrive in.
  return {
    missing: missing.sort(byKey),
    unexpected: unexpected.sort(byKey),
    mismatched: mismatched.sort((a, b) => byKey(a.key, b.key)),
  };
}

/**
 * The form a value takes for comparison: a number if the text is a plain number,
 * otherwise the text trimmed and in lower case. null and undefined count as empty text.
 */
export function normaliseValue(value: FieldValue): string | number {
  if (typeof value === 'number') return value;
  const text = (value ?? '').trim();
  return PLAIN_NUMBER.test(text) ? Number(text) : text.toLowerCase();
}

export function valuesEqual(expected: FieldValue, actual: FieldValue): boolean {
  return normaliseValue(expected) === normaliseValue(actual);
}

/** Digits with an optional sign and decimal part, e.g. "1500", "-3", "2200.50", ".5". */
const PLAIN_NUMBER = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

interface KeyedRow {
  /** The key as written in the input (trimmed), used in the result. */
  key: string;
  record: DataRecord;
  /** 1-based position in the input list, used in error messages. */
  rowNumber: number;
}

/** Builds a lookup from key to row. Keys follow the text rule: trimmed and case-insensitive. */
function indexByKey(records: readonly DataRecord[], keyField: string, source: Source): Map<string, KeyedRow> {
  const index = new Map<string, KeyedRow>();
  records.forEach((record, position) => {
    const rowNumber = position + 1;
    const key = String(record[keyField] ?? '').trim();
    if (key === '') throw new MissingKeyError(keyField, source, rowNumber);

    const matchKey = key.toLowerCase();
    const firstRow = index.get(matchKey);
    if (firstRow) throw new DuplicateKeyError(key, source, firstRow.rowNumber, rowNumber);

    index.set(matchKey, { key, record, rowNumber });
  });
  return index;
}

/** Every non-key field that differs between two rows with the same key. */
function compareFields(expected: KeyedRow, actual: KeyedRow, keyField: string): FieldMismatch[] {
  const fields = new Set([...Object.keys(expected.record), ...Object.keys(actual.record)]);
  fields.delete(keyField);

  return [...fields]
    .filter((field) => !valuesEqual(expected.record[field], actual.record[field]))
    .map((field) => ({
      key: expected.key,
      field,
      expected: expected.record[field],
      actual: actual.record[field],
    }));
}

/** Natural sort order, so "P2" comes before "P10". */
function byKey(a: string, b: string): number {
  return a.localeCompare(b, 'en', { numeric: true });
}
