import { describe, expect, it } from "vitest";
import { passwordScore } from "../password";

describe("passwordScore", () => {
  it("counts the rules met, and stays weak below the minimum length", () => {
    expect(["", "Aa1!", "abcdefgh", "abcdefg1", "Abcdefg1", "Klinik2026!"].map(passwordScore)).toEqual([0, 1, 1, 2, 3, 4]);
  });
});
