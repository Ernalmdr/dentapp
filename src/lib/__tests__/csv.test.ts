import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "../csv";

describe("toCsv", () => {
  it("separates with semicolons and starts with a UTF-8 mark", () => {
    expect(toCsv(["Ad", "Tutar"], [["Ayşe", 12.5]])).toBe("\uFEFFAd;Tutar\r\nAyşe;12,5\r\n");
  });
  it("quotes separators, quotes and line breaks", () => {
    expect(toCsv(["Not"], [['a;"b"\nc']])).toContain('"a;""b""\nc"');
  });
  it("keeps a formula from running in the spreadsheet", () => {
    expect(toCsv(["Not"], [["=HYPERLINK(1)"], [undefined]])).toContain("\r\n'=HYPERLINK(1)\r\n\r\n");
  });
});

describe("parseCsv", () => {
  it("reads quoted cells with separators, quotes and line breaks", () => {
    expect(parseCsv('Ad;Not\r\n"Kaya; Ali";"a ""b""\nc"\r\n')).toEqual([["Ad", "Not"], ["Kaya; Ali", 'a "b"\nc']]);
  });
  it("finds the separator, also when addresses have commas", () => {
    expect(parseCsv("Ad;Adres\nAli;Moda Cad., No 3, Kadıköy")[1]).toEqual(["Ali", "Moda Cad., No 3, Kadıköy"]);
    expect(parseCsv("Ad,Soyad\nAli,Kaya")[1]).toEqual(["Ali", "Kaya"]);
    expect(parseCsv("Ad\tSoyad\nAli\tKaya")[1]).toEqual(["Ali", "Kaya"]);
  });
  it("reads back what toCsv writes", () => {
    expect(parseCsv(toCsv(["Ad", "Not"], [["Ayşe", 'x;"y"']]))).toEqual([["Ad", "Not"], ["Ayşe", 'x;"y"']]);
  });
});
