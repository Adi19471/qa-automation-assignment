import path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  compareRecords,
  DuplicateKeyError,
  MissingKeyError,
  type ComparisonResult,
  type DataRecord,
} from '../src/compare-records';
import { loadCsv } from '../src/csv-loader';

const KEY = 'policy_id';
const NO_DIFFERENCES: ComparisonResult = { missing: [], unexpected: [], mismatched: [] };

function policy(id: string, fields: Partial<Record<'holder' | 'premium' | 'status', string>> = {}): DataRecord {
  return { policy_id: id, holder: 'Asha Mehta', premium: '1500.00', status: 'Active', ...fields };
}

test.describe('compareRecords: sample data', () => {
  test('reports exactly the real differences between expected.csv and actual.csv', () => {
    const dataDir = path.join(__dirname, '..', 'data');
    const expected = loadCsv(path.join(dataDir, 'expected.csv'));
    const actual = loadCsv(path.join(dataDir, 'actual.csv'));

    expect(compareRecords(expected, actual, KEY)).toEqual({
      missing: ['P1004'],
      unexpected: ['P1006'],
      mismatched: [
        { key: 'P1003', field: 'premium', expected: '980.00', actual: '890.00' },
        { key: 'P1005', field: 'status', expected: 'Active', actual: 'Cancelled' },
      ],
    });
  });
});

test.describe('compareRecords: matching rows', () => {
  test('identical lists have no differences', () => {
    const rows = [policy('P1'), policy('P2')];
    expect(compareRecords(rows, rows, KEY)).toEqual(NO_DIFFERENCES);
  });

  test('empty lists have no differences', () => {
    expect(compareRecords([], [], KEY)).toEqual(NO_DIFFERENCES);
  });

  test('row order does not change the result', () => {
    const expected = [policy('P1'), policy('P2', { status: 'Lapsed' }), policy('P3')];
    const actual = [policy('P4'), policy('P2'), policy('P1')];

    const result = compareRecords(expected, actual, KEY);
    const reversedResult = compareRecords([...expected].reverse(), [...actual].reverse(), KEY);

    expect(result).toEqual({
      missing: ['P3'],
      unexpected: ['P4'],
      mismatched: [{ key: 'P2', field: 'status', expected: 'Lapsed', actual: 'Active' }],
    });
    expect(reversedResult).toEqual(result);
  });

  test('keys are matched ignoring surrounding spaces and letter case', () => {
    const result = compareRecords([policy('P1001')], [policy('  p1001 ')], KEY);
    expect(result).toEqual(NO_DIFFERENCES);
  });

  test('does not change the input lists', () => {
    const expected = Object.freeze([Object.freeze(policy('P2')), Object.freeze(policy('P1'))]);
    const actual = Object.freeze([Object.freeze(policy('P1', { status: 'Lapsed' }))]);

    expect(() => compareRecords(expected, actual, KEY)).not.toThrow();
  });
});

test.describe('compareRecords: value rules', () => {
  test('text ignores leading/trailing spaces and letter case', () => {
    const expected = [policy('P1', { holder: 'Ravi Kumar', status: 'Active' })];
    const actual = [policy('P1', { holder: '  ravi KUMAR ', status: 'ACTIVE' })];

    expect(compareRecords(expected, actual, KEY)).toEqual(NO_DIFFERENCES);
  });

  test('spaces inside text still count', () => {
    const result = compareRecords([policy('P1', { holder: 'Ravi Kumar' })], [policy('P1', { holder: 'RaviKumar' })], KEY);
    expect(result.mismatched).toEqual([{ key: 'P1', field: 'holder', expected: 'Ravi Kumar', actual: 'RaviKumar' }]);
  });

  for (const [expectedPremium, actualPremium] of [
    ['1500.00', '1500'],
    ['2200.50', '2200.5'],
    [' 1250.75 ', '1250.750'],
    ['0.5', '.5'],
  ]) {
    test(`numbers are compared by value: "${expectedPremium}" equals "${actualPremium}"`, () => {
      const result = compareRecords(
        [policy('P1', { premium: expectedPremium })],
        [policy('P1', { premium: actualPremium })],
        KEY,
      );
      expect(result).toEqual(NO_DIFFERENCES);
    });
  }

  test('numbers stored as JS numbers equal the same number written as text', () => {
    const result = compareRecords([{ policy_id: 'P1', premium: 1500 }], [{ policy_id: 'P1', premium: '1500.00' }], KEY);
    expect(result).toEqual(NO_DIFFERENCES);
  });

  test('different numbers are reported with their original text', () => {
    const result = compareRecords([policy('P1', { premium: '980.00' })], [policy('P1', { premium: '890.00' })], KEY);
    expect(result.mismatched).toEqual([{ key: 'P1', field: 'premium', expected: '980.00', actual: '890.00' }]);
  });

  test('an empty value is not equal to zero', () => {
    const result = compareRecords([policy('P1', { premium: '' })], [policy('P1', { premium: '0' })], KEY);
    expect(result.mismatched).toEqual([{ key: 'P1', field: 'premium', expected: '', actual: '0' }]);
  });

  test('each differing field of a row is reported separately', () => {
    const result = compareRecords(
      [policy('P1', { premium: '100', status: 'Active' })],
      [policy('P1', { premium: '200', status: 'Lapsed' })],
      KEY,
    );
    expect(result.mismatched).toEqual([
      { key: 'P1', field: 'premium', expected: '100', actual: '200' },
      { key: 'P1', field: 'status', expected: 'Active', actual: 'Lapsed' },
    ]);
  });

  test('a field that exists on only one side is reported as a mismatch', () => {
    const result = compareRecords([{ policy_id: 'P1', status: 'Active' }], [{ policy_id: 'P1' }], KEY);
    expect(result.mismatched).toEqual([{ key: 'P1', field: 'status', expected: 'Active', actual: undefined }]);
  });
});

test.describe('compareRecords: invalid input', () => {
  test('a duplicate key in expected throws an error naming the key', () => {
    const expected = [policy('P1'), policy('P2'), policy('P1')];
    expect(() => compareRecords(expected, [], KEY)).toThrow(DuplicateKeyError);
    expect(() => compareRecords(expected, [], KEY)).toThrow('Duplicate key "P1" in expected records (rows 1 and 3).');
  });

  test('a duplicate key in actual throws an error naming the key', () => {
    expect(() => compareRecords([], [policy('P7'), policy('P7')], KEY)).toThrow(
      'Duplicate key "P7" in actual records (rows 1 and 2).',
    );
  });

  test('keys that differ only by spaces or case count as duplicates', () => {
    expect(() => compareRecords([policy('P1'), policy(' p1 ')], [], KEY)).toThrow(DuplicateKeyError);
  });

  test('a row without a key value throws an error naming the row and column', () => {
    const actual = [policy('P1'), policy('   ')];
    expect(() => compareRecords([], actual, KEY)).toThrow(MissingKeyError);
    expect(() => compareRecords([], actual, KEY)).toThrow('Row 2 of actual records has no value in key column "policy_id".');
  });
});
