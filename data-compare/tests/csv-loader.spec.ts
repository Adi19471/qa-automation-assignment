import { expect, test } from '@playwright/test';
import { parseCsv } from '../src/csv-loader';

test.describe('parseCsv', () => {
  test('returns one record per data row, keyed by the header', () => {
    const records = parseCsv('policy_id,holder,premium\nP1001,Asha Mehta,1500.00\nP1002,Ravi Kumar,2200.50\n');

    expect(records).toEqual([
      { policy_id: 'P1001', holder: 'Asha Mehta', premium: '1500.00' },
      { policy_id: 'P1002', holder: 'Ravi Kumar', premium: '2200.50' },
    ]);
  });

  test('keeps values exactly as written, including spaces', () => {
    expect(parseCsv('id,holder\nP1, Asha \n')).toEqual([{ id: 'P1', holder: ' Asha ' }]);
  });

  test('trims header names, skips blank lines and handles a byte order mark and Windows line endings', () => {
    expect(parseCsv('\uFEFF id , status \r\nP1,Active\r\n\r\n')).toEqual([{ id: 'P1', status: 'Active' }]);
  });

  test('handles quoted values that contain commas', () => {
    expect(parseCsv('id,holder\nP1,"Mehta, Asha"\n')).toEqual([{ id: 'P1', holder: 'Mehta, Asha' }]);
  });

  test('rejects a row with the wrong number of columns', () => {
    expect(() => parseCsv('id,holder\nP1,Asha,extra\n')).toThrow(/Invalid Record Length/);
  });
});
