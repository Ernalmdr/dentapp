import { describe, expect, it } from "vitest";
import { foldSearch, matchesPatient } from "../search-text";

const patient = { firstName: "Işıl", lastName: "Açıkkalın", hsNo: "HS-0012", phone: "+905324567890", tcNo: "12345678901" };

describe("foldSearch", () => {
  it("drops case and Turkish letters", () => {
    expect(foldSearch("İĞÜŞÖÇ Iı")).toBe("igusoc ii");
  });
});

describe("matchesPatient", () => {
  it.each(["acikkalin", "AÇIKKALIN", "isil aç", "hs-0012", "0532 456 78 90", "+90 532 456 78 90", "532 456", "(0532) 456", "12345678901", "0532"])("finds by %s", (query) => {
    expect(matchesPatient(patient, query)).toBe(true);
  });

  it.each(["yılmaz", "0533 456", "05", "ali 532"])("does not find by %s", (query) => {
    expect(matchesPatient(patient, query)).toBe(false);
  });

  it("finds a number stored with a leading zero by its international form", () => {
    expect(matchesPatient({ ...patient, phone: "0532 456 78 90" }, "+90 532 456")).toBe(true);
  });
});
