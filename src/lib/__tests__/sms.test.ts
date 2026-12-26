import { describe, expect, it } from "vitest";
import { smsCount, toMobileNumber } from "../sms";

describe("toMobileNumber", () => {
  it.each(["0555 111 22 33", "+90 555 111 22 33", "00905551112233", "5551112233", "(0555) 111-22-33"])("reads %s", (phone) => {
    expect(toMobileNumber(phone)).toBe("5551112233");
  });

  it.each(["0216 123 45 67", "+49 151 23456789", "0555 111 22 3", ""])("leaves out %s", (phone) => {
    expect(toMobileNumber(phone)).toBeNull();
  });
});

describe("smsCount", () => {
  it("counts Turkish letters twice and splits long texts", () => {
    expect(smsCount("a".repeat(150))).toBe(1);
    expect(smsCount("a".repeat(151))).toBe(2);
    expect(smsCount("ş".repeat(75))).toBe(1);
    expect(smsCount("ş".repeat(76))).toBe(2);
  });
});
