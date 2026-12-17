/**
 * Compares two CSV files and prints the result.
 *
 *   npm run compare                                          sample data in data-compare/data
 *   npm run compare -- <expected.csv> <actual.csv> [keyColumn]
 *   npm run compare -- --json                                print the returned data instead of the report
 */
import path from 'node:path';
import { parseArgs } from 'node:util';
import { compareRecords } from './compare-records';
import { loadCsv } from './csv-loader';
import { formatReport } from './format-report';

const SAMPLE_DATA_DIR = path.join(__dirname, '..', 'data');

function main(): void {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { json: { type: 'boolean', default: false } },
  });
  const [
    expectedPath = path.join(SAMPLE_DATA_DIR, 'expected.csv'),
    actualPath = path.join(SAMPLE_DATA_DIR, 'actual.csv'),
    keyColumn = 'policy_id',
  ] = positionals;

  const result = compareRecords(loadCsv(expectedPath), loadCsv(actualPath), keyColumn);

  if (values.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`Comparing ${displayPath(expectedPath)} with ${displayPath(actualPath)} on "${keyColumn}"\n`);
    console.log(formatReport(result));
  }
}

function displayPath(filePath: string): string {
  return path.relative(process.cwd(), filePath) || filePath;
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
