import { describe, expect, it } from "vitest";
import { identityOf, isValidTcNo, maskedIdentity } from "../identity";
import { maskPassportNo } from "../mask";

describe("isValidTcNo", () => {
  it("accepts numbers with correct check digits", () => {
    for (const no of ["10000000146", "10000000214"]) expect(isValidTcNo(no)).toBe(true);
  });
  it("refuses wrong check digits, a leading zero and other lengths", () => {
    for (const no of ["11111111111", "12345678901", "10000000147", "01000000146", "1000000014", ""]) expect(isValidTcNo(no)).toBe(false);
  });
});

describe("identityOf", () => {
  it("prefers the T.C. number", () => {
    expect(identityOf({ tcNo: "10000000146", passportNo: "U1234567" })).toEqual({ label: "T.C. Kimlik No", value: "10000000146", masked: "100******46" });
  });
  it("falls back to the passport", () => {
    expect(maskedIdentity({ tcNo: null, passportNo: "U1234567" })).toEqual({ label: "Pasaport No", value: "U1****67" });
  });
  it("is empty without either", () => expect(identityOf({})).toEqual({ label: "T.C. Kimlik No", value: "", masked: "" }));
});

describe("maskPassportNo", () => {
  it("fully hides short numbers", () => expect(maskPassportNo("AB123")).toBe("*****"));
});
