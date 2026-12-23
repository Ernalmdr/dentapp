import { describe, expect, it } from "vitest";
import { nextCode } from "../codes";

describe("nextCode", () => {
  it("continues the series and ignores other codes", () => {
    expect(nextCode("DNTS", ["DNTS-309", "8690000000005", "DNTS-x"])).toBe("DNTS-310");
  });
  it("starts at 101", () => {
    expect(nextCode("KLN", ["TDB-4001"])).toBe("KLN-101");
  });
});
