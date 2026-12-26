import { describe, expect, it } from "vitest";
import { TableFileError, decodeText, readTableFile } from "../table-file";

const bytes = (...values: number[]) => new Uint8Array(values);

describe("decodeText", () => {
  it("reads UTF-8 with and without a mark", () => {
    expect(decodeText(new TextEncoder().encode("Işıl Çağ"))).toBe("Işıl Çağ");
    expect(decodeText(new TextEncoder().encode("\uFEFFŞükrü"))).toBe("Şükrü");
  });
  it("reads Turkish Windows text", () => {
    // "Şığüİ" in Windows-1254
    expect(decodeText(bytes(0xde, 0xfd, 0xf0, 0xfc, 0xdd))).toBe("Şığüİ");
  });
  it("reads UTF-16, which Excel calls Unicode text", () => {
    expect(decodeText(bytes(0xff, 0xfe, 0x5e, 0x01))).toBe("Ş");
  });
});

describe("readTableFile", () => {
  it("reads a CSV", async () => {
    expect(await readTableFile(new Blob(["Ad;Soyad\r\nAyşe;Işık\r\n"]))).toEqual([["Ad", "Soyad"], ["Ayşe", "Işık"]]);
  });
  it("explains an old Excel file and a PDF", async () => {
    await expect(readTableFile(new Blob([bytes(0xd0, 0xcf, 0x11, 0xe0)]))).rejects.toThrow(".xlsx");
    await expect(readTableFile(new Blob(["%PDF-1.7"]))).rejects.toThrow(TableFileError);
  });
});
