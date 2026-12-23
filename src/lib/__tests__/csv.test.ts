import { describe, expect, it } from "vitest";
import { toCsv } from "../csv";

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
