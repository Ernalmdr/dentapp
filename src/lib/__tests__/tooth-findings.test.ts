import { describe, expect, it } from "vitest";
import { chartOfFindings, diffFindings, type ToothFindingDto } from "../tooth-findings";

const finding = (over: Partial<ToothFindingDto>): ToothFindingDto => ({
  id: "f1",
  toothNo: 16,
  surface: "O",
  finding: "Çürük",
  foundOn: "2026-12-01",
  ...over,
});

describe("chartOfFindings", () => {
  it("draws current findings and leaves removed ones out", () => {
    const chart = chartOfFindings([
      finding({}),
      finding({ id: "f2", toothNo: 36, surface: null, finding: "İmplant" }),
      finding({ id: "f3", toothNo: 11, surface: null, finding: "Eksik", removedAt: "2026-12-02T10:00:00Z" }),
    ]);
    expect(chart[16].surfaces.O).toBe("decay_planned");
    expect(chart[36].condition).toBe("implant");
    expect(chart[11]).toBeUndefined();
  });
});

describe("diffFindings", () => {
  it("adds new findings and removes the ones no longer drawn", () => {
    const current = [finding({})];
    const next = chartOfFindings(current);
    next[16].surfaces.O = "existing_filling"; // decay filled
    next[46] = { id: 46, surfaces: { M: "healthy", D: "healthy", O: "healthy", B: "healthy", L: "healthy" }, condition: "missing" };

    const { add, remove } = diffFindings(current, next);
    expect(add).toEqual([
      { toothNo: 16, surface: "O", finding: "Mevcut Dolgu" },
      { toothNo: 46, surface: null, finding: "Eksik" },
    ]);
    expect(remove.map((f) => f.id)).toEqual(["f1"]);
  });

  it("changes nothing when the chart is unchanged", () => {
    const current = [finding({})];
    expect(diffFindings(current, chartOfFindings(current))).toEqual({ add: [], remove: [] });
  });
});
