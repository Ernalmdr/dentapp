import { describe, expect, it } from "vitest";
import { amountToWords, numberToWords } from "../print/number-words";
import { cashTotals, type CashDayMovement } from "../finance";
import { encodeCode128, encodeEan13, isCode128, isEan13 } from "../print/barcode";
import { invoiceTotals } from "../print/invoice-totals";
import { restPeriod, splitDiagnosis } from "../print/report-text";
import { toothMarks } from "../print/tooth-marks";
import type { InvoiceItem } from "../types";
import { paginate, type MeasuredBlock } from "../print/paginate";

const rows = (n: number, height = 10): MeasuredBlock[] => Array.from({ length: n }, () => ({ height }));

describe("paginate", () => {
  it("keeps everything on one page when it fits", () => {
    expect(paginate(rows(3), { first: 50, rest: 80, closing: 20 })).toEqual([[0, 1, 2]]);
    expect(paginate([], { first: 50, rest: 80, closing: 20 })).toEqual([[]]);
  });

  it("uses the taller free area of the later pages", () => {
    expect(paginate(rows(12), { first: 30, rest: 50, closing: 0 })).toEqual([[0, 1, 2], [3, 4, 5, 6, 7], [8, 9, 10, 11]]);
  });

  it("counts the repeated table head on a new page", () => {
    const blocks = rows(7).map((b) => ({ ...b, headHeight: 10 }));
    expect(paginate(blocks, { first: 40, rest: 30, closing: 0 })).toEqual([[0, 1, 2], [3, 4], [5, 6]]);
  });

  it("never leaves a title at the bottom of a page", () => {
    const blocks = [{ height: 30 }, { height: 10, keepWithNext: true }, { height: 20 }];
    expect(paginate(blocks, { first: 45, rest: 60, closing: 0 })).toEqual([[0], [1, 2]]);
  });

  it("starts a new page where asked", () => {
    expect(paginate([{ height: 10 }, { height: 10, breakBefore: true }], { first: 50, rest: 50, closing: 0 })).toEqual([[0], [1]]);
  });

  it("moves the last block along when the signature does not fit", () => {
    expect(paginate(rows(4), { first: 45, rest: 60, closing: 20 })).toEqual([[0, 1, 2], [3]]);
  });
});

describe("number words", () => {
  it("writes whole numbers", () => {
    expect(numberToWords(0)).toBe("sıfır");
    expect(numberToWords(2)).toBe("iki");
    expect(numberToWords(100)).toBe("yüz");
    expect(numberToWords(1000)).toBe("bin");
    expect(numberToWords(21_375)).toBe("yirmi bir bin üç yüz yetmiş beş");
    expect(numberToWords(1_001_000)).toBe("bir milyon bin");
  });

  it("writes amounts", () => {
    expect(amountToWords(4500)).toBe("Dört bin beş yüz Türk lirası");
    expect(amountToWords(1250.5)).toBe("Bin iki yüz elli Türk lirası elli kuruş");
    expect(amountToWords(0.05)).toBe("Beş kuruş");
    expect(amountToWords(0)).toBe("Sıfır Türk lirası");
    expect(amountToWords(0.29 + 1000)).toBe("Bin Türk lirası yirmi dokuz kuruş");
  });
});

describe("barcodes", () => {
  it("checks the EAN-13 check digit", () => {
    expect(isEan13("8690504012345")).toBe(false);
    expect(isEan13("4006381333931")).toBe(true);
    expect(isEan13("DNTS-309")).toBe(false);
  });

  it("encodes a known EAN-13 code", () => {
    expect(encodeEan13("4006381333931")).toBe(
      "10100011010100111010111101111010001001011001101010100001010000101000010111010010000101100110101",
    );
  });

  it("encodes Code 128 with start, check digit and stop", () => {
    // Start B, "A", check digit (104 + 33) % 103 = 34, stop
    expect(encodeCode128("A")).toBe("11010010000" + "10100011000" + "10001011000" + "1100011101011");
    expect(isCode128("ŞIRINGA")).toBe(false);
  });
});

describe("report text", () => {
  it("splits the ICD code from the diagnosis", () => {
    expect(splitDiagnosis("K04.0 - Akut Pulpitis")).toEqual({ code: "K04.0", name: "Akut Pulpitis" });
    expect(splitDiagnosis("Diş çekimi sonrası")).toEqual({ name: "Diş çekimi sonrası" });
  });

  it("counts the first day as a rest day, across months", () => {
    expect(restPeriod("2026-12-30", 3)).toEqual({ start: "30.12.2026", end: "01.01.2027", back: "02.01.2027" });
    expect(restPeriod("2026-12-10", 1)).toEqual({ start: "10.12.2026", end: "10.12.2026", back: "11.12.2026" });
  });
});

describe("toothMarks", () => {
  const onDay = { foundOn: "2026-12-01", createdAt: "2026-12-01T09:00:00Z" };

  it("shows the strongest mark, ignoring removed findings and unfinished treatments", () => {
    const marks = toothMarks(
      [
        { ...onDay, toothNo: 16, surface: "O", finding: "Çürük" },
        { ...onDay, toothNo: 16, surface: null, finding: "Kron" },
        { ...onDay, toothNo: 21, surface: "O", finding: "Çürük", removedAt: "2026-12-01" },
      ],
      [
        { ...onDay, name: "Kompozit Dolgu", toothNo: 24, status: "Tamamlandı" },
        { ...onDay, name: "Kanal Tedavisi", toothNo: 25, status: "Planlandı" },
        { ...onDay, name: "İmplant", toothNo: 36, status: "Planlandı" },
        { ...onDay, name: "İmplant", toothNo: 46, status: "İptal" },
        { ...onDay, name: "Fissür Örtücü", toothNo: 47, status: "Tamamlandı" },
      ],
    );
    expect(new Map(marks)).toEqual(new Map([[16, "R"], [24, "D"], [36, "İ"], [47, "F"]]));
  });
});

describe("totals", () => {
  it("groups KDV by rate without rounding drift", () => {
    const item = { id: "1", description: "x", withholding: 0 };
    const totals = invoiceTotals([
      { ...item, amount: 110.1, discount: 0, vatPercent: 10, vat: 10.01, total: 110.1 },
      { ...item, amount: 120, discount: 20, vatPercent: 20, vat: 16.67, total: 100 },
      { ...item, amount: 110.2, discount: 0, vatPercent: 10, vat: 10.02, total: 110.2 },
    ] as unknown as InvoiceItem[]);
    expect(totals).toEqual({
      gross: 340.3,
      discount: 20,
      net: 283.6,
      vat: [{ percent: 10, amount: 20.03 }, { percent: 20, amount: 16.67 }],
      withholding: 0,
      total: 320.3,
    });
  });

  it("sums a cash day", () => {
    const row = (type: "Gelir" | "Gider", amount: number) => ({ type, amount }) as CashDayMovement;
    expect(cashTotals([row("Gelir", 0.1), row("Gelir", 0.2), row("Gider", 0.5)])).toEqual({ count: 3, income: 0.3, expense: 0.5, net: -0.2 });
  });
});
