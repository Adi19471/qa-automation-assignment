import type { ComparisonResult, FieldValue } from './compare-records';

/** Turns a comparison result into a short, readable text report. */
export function formatReport(result: ComparisonResult): string {
  const { missing, unexpected, mismatched } = result;
  if (missing.length === 0 && unexpected.length === 0 && mismatched.length === 0) {
    return 'No differences found.';
  }

  return [
    section('Missing (in expected, not in actual)', missing),
    section('Unexpected (in actual, not in expected)', unexpected),
    section(
      'Mismatched fields',
      mismatched.map(
        ({ key, field, expected, actual }) =>
          `${key} ${field}: expected ${show(expected)}, actual ${show(actual)}`,
      ),
    ),
  ].join('\n');
}

function section(title: string, lines: string[]): string {
  const body = lines.length > 0 ? lines.map((line) => `  - ${line}`) : ['  (none)'];
  return [`${title}: ${lines.length}`, ...body].join('\n');
}

/** Quotes text so stray spaces are visible; marks absent values explicitly. */
function show(value: FieldValue): string {
  return value === null || value === undefined ? '(no value)' : JSON.stringify(value);
}
