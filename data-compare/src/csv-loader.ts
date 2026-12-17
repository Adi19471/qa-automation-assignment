import { readFileSync } from 'node:fs';
import { parse } from 'csv-parse/sync';
import type { DataRecord } from './compare-records';

/**
 * Parses CSV text that has a header row into one record per data row.
 * Values are kept exactly as written (as text): normalising them is the comparison's job.
 */
export function parseCsv(content: string): DataRecord[] {
  return parse<Record<string, string>>(content, {
    columns: (header: string[]) => header.map((name) => name.trim()),
    skip_empty_lines: true,
    bom: true,
  });
}

export function loadCsv(filePath: string): DataRecord[] {
  return parseCsv(readFileSync(filePath, 'utf8'));
}
