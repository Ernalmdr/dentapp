import { describe, expect, it } from "vitest";
import { DISTRICTS, PROVINCES, districtsOf } from "@/lib/provinces";

describe("provinces", () => {
  it("lists 81 provinces and 973 districts", () => {
    expect(PROVINCES).toHaveLength(81);
    expect(Object.values(DISTRICTS).flat()).toHaveLength(973);
  });

  it("offers the districts of the typed province, whatever the case", () => {
    expect(districtsOf(" izmir ")).toContain("Karşıyaka");
    expect(districtsOf("İzmir")).not.toContain("Kadıköy");
  });

  it("offers every district while the province is unknown", () => {
    expect(districtsOf("")).toContain("Kadıköy");
  });
});
