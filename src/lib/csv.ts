type Cell = string | number | null | undefined;

/** Quotes a value when needed; text a spreadsheet would run as a formula is made plain text. */
function csvCell(value: Cell): string {
  if (typeof value === "number") return String(value).replace(".", ",");
  const text = value ?? "";
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[";\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** A table for Turkish Excel: semicolons between columns and a mark that says the file is UTF-8. */
export const toCsv = (header: string[], rows: Cell[][]) =>
  `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n")}\r\n`;

export const csvBlob = (header: string[], rows: Cell[][]) => new Blob([toCsv(header, rows)], { type: "text/csv;charset=utf-8" });
