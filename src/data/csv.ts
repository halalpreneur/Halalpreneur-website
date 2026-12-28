// Makes a CSV file: a simple table that Excel and Google Sheets can open.

// Excel runs a cell that starts with = + - or @ like a formula. A bad person could send one in the form.
// An apostrophe in front makes it normal text. That is why phone numbers look like '+9198…
const isFormula = /^[\s"']*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20|%]/;

export function cell(value: unknown): string {
  let text = String(value ?? '');
  if (isFormula.test(text)) text = "'" + text;
  return `"${text.replaceAll('"', '""')}"`;
}

/** The sign at the start tells Excel that ₹, Hindi and Urdu letters are inside. */
export const csv = (rows: unknown[][]) => '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
