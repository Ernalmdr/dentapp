import { describe, expect, it } from "vitest";
import { maskPhone, maskTcNo } from "../mask";

describe("maskTcNo", () => {
  it("keeps the first three and last two digits", () => expect(maskTcNo("12345678950")).toBe("123******50"));
  it("hides malformed numbers entirely and leaves empty values empty", () => {
    expect(maskTcNo("1234")).toBe("***********");
    expect(maskTcNo(undefined)).toBe("");
  });
});

describe("maskPhone", () => {
  it("keeps the area code and last two digits in any notation", () => {
    expect(maskPhone("0555 123 45 67")).toBe("0555 *** ** 67");
    expect(maskPhone("+90 (555) 123-45-67")).toBe("0555 *** ** 67");
    expect(maskPhone("5551234567")).toBe("0555 *** ** 67");
  });
  it("hides short numbers and leaves empty values empty", () => {
    expect(maskPhone("12345")).toBe("***");
    expect(maskPhone("")).toBe("");
  });
});
