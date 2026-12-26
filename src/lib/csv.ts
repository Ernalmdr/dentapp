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

/** Semicolon or tab when half of the first lines have one; commas also occur inside addresses, so they come last. */
function delimiterOf(text: string): string {
  const lines = text.split(/\r\n|\r|\n/, 20).filter((line) => line.trim());
  return [";", "\t"].find((d) => lines.filter((line) => line.includes(d)).length * 2 >= lines.length && lines.length > 0) ?? ",";
}

/** Rows and cells of a CSV text with any of the usual separators; quoted cells may hold separators and line breaks. */
export function parseCsv(source: string): string[][] {
  const text = source.replace(/^\uFEFF/, "").replace(/^sep=.\r?\n/i, "");
  const delimiter = delimiterOf(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    row.push(cell);
    cell = "";
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === delimiter) endCell();
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else cell += char;
  }
  if (cell || row.length > 0) endRow();
  return rows;
}
