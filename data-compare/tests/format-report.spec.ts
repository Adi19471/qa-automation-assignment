import { expect, test } from '@playwright/test';
import { formatReport } from '../src/format-report';

test.describe('formatReport', () => {
  test('lists missing, unexpected and mismatched entries', () => {
    const report = formatReport({
      missing: ['P1004'],
      unexpected: ['P1006'],
      mismatched: [{ key: 'P1003', field: 'premium', expected: '980.00', actual: '890.00' }],
    });

    expect(report).toBe(
      [
        'Missing (in expected, not in actual): 1',
        '  - P1004',
        'Unexpected (in actual, not in expected): 1',
        '  - P1006',
        'Mismatched fields: 1',
        '  - P1003 premium: expected "980.00", actual "890.00"',
      ].join('\n'),
    );
  });

  test('marks empty sections and absent values', () => {
    const report = formatReport({
      missing: [],
      unexpected: [],
      mismatched: [{ key: 'P1', field: 'status', expected: 'Active', actual: undefined }],
    });

    expect(report).toContain('Missing (in expected, not in actual): 0\n  (none)');
    expect(report).toContain('  - P1 status: expected "Active", actual (no value)');
  });

  test('says so when there are no differences', () => {
    expect(formatReport({ missing: [], unexpected: [], mismatched: [] })).toBe('No differences found.');
  });
});
