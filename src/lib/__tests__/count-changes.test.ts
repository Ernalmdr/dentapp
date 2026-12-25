import { describe, expect, it } from "vitest";
import { countChanges } from "../count-changes";

describe("countChanges", () => {
  it("counts every value that differs, at any depth", () => {
    const before = { a: 1, list: [{ on: true }, { on: false }], keep: { x: "y" } };
    expect(countChanges(before, structuredClone(before))).toBe(0);
    expect(countChanges(before, { a: 2, list: [{ on: false }, { on: false }], keep: { x: "y" } })).toBe(2);
  });

  it("counts an added or removed item once", () => {
    expect(countChanges([{ id: 1, name: "a" }], [])).toBe(1);
    expect(countChanges({ logo: null }, { logo: "data:..." })).toBe(1);
  });
});
