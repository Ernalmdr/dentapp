import { describe, expect, it } from "vitest";
import { orderMailto, orderText, suggestedQuantity } from "../stock-order";

const line = { name: "Kompozit A2", barcode: "DNTS-101", brand: "3M", unit: "Tüp", quantity: 6 };

describe("stock order", () => {
  it("suggests enough to reach twice the critical level, at least one", () => {
    expect(suggestedQuantity({ quantity: 2, minThreshold: 5 })).toBe(8);
    expect(suggestedQuantity({ quantity: 40, minThreshold: 5 })).toBe(1);
  });

  it("writes the lines, the note and the clinic", () => {
    const text = orderText({ supplier: { id: "1", name: "Depo", contactPerson: "Ayşe" }, lines: [line], note: " Acil " }, "Klinik");
    expect(text).toContain("Merhaba Ayşe,");
    expect(text).toContain("- 3M Kompozit A2 (DNTS-101): 6 Tüp");
    expect(text.endsWith("Acil\n\nKlinik")).toBe(true);
  });

  it("encodes the mail link", () => {
    const url = orderMailto({ supplier: { id: "1", name: "Depo", email: "siparis@depo.test" }, lines: [line], note: "" }, "Diş & Klinik");
    expect(url.startsWith("mailto:siparis@depo.test?subject=Di%C5%9F%20%26%20Klinik")).toBe(true);
  });
});
