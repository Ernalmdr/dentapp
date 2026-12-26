import { parseCsv } from "./csv";

/** A file that cannot be read as a table; the message is for the user. */
export class TableFileError extends Error {}

export const TABLE_FILE_TYPES = ".xlsx,.csv,.txt";
const MAX_BYTES = 20 * 1024 * 1024;

const startsWith = (bytes: Uint8Array, ...signature: number[]) => signature.every((byte, i) => bytes[i] === byte);

/** Text of a CSV file. Files that are not Unicode come from Turkish Windows programs (Windows-1254). */
export function decodeText(bytes: Uint8Array): string {
  if (startsWith(bytes, 0xff, 0xfe)) return new TextDecoder("utf-16le").decode(bytes);
  if (startsWith(bytes, 0xfe, 0xff)) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1254").decode(bytes);
  }
}

const cellText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  return value instanceof Date ? value.toISOString().slice(0, 10).split("-").reverse().join(".") : String(value);
};

/** Rows of an Excel (.xlsx, first sheet) or CSV file as text. */
export async function readTableFile(file: Blob): Promise<string[][]> {
  if (file.size > MAX_BYTES) throw new TableFileError("Dosya 20 MB'tan büyük. Lütfen dosyayı bölerek yükleyiniz.");
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  // The content decides, not the extension: old programs save all kinds of files as ".xls".
  if (startsWith(bytes, 0x50, 0x4b)) {
    const { readSheet } = await import("read-excel-file/universal-single-thread");
    const rows = await readSheet(buffer).catch(() => {
      throw new TableFileError("Excel dosyası okunamadı. Dosya şifreliyse şifresini kaldırıp yeniden kaydediniz.");
    });
    return rows.map((row) => row.map(cellText));
  }
  if (startsWith(bytes, 0xd0, 0xcf, 0x11, 0xe0) || startsWith(bytes, 0x3c)) {
    throw new TableFileError("Bu dosya eski Excel biçiminde. Excel'de açıp \"Farklı Kaydet\" ile Excel Çalışma Kitabı (.xlsx) olarak kaydediniz.");
  }
  if (startsWith(bytes, 0x25, 0x50, 0x44, 0x46)) throw new TableFileError("PDF dosyası aktarılamaz. Lütfen Excel ya da CSV dosyası seçiniz.");
  return parseCsv(decodeText(bytes));
}
