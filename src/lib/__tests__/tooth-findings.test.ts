import { describe, expect, it } from "vitest";
import { diffFindings, type FindingKey, type ToothFindingDto } from "../tooth-findings";

const finding = (over: Partial<ToothFindingDto>): ToothFindingDto => ({
  id: "f1",
  toothNo: 16,
  surface: "O",
  finding: "Çürük",
  foundOn: "2026-12-01",
  ...over,
});

describe("diffFindings", () => {
  const current = [
    finding({}),
    finding({ id: "f2", surface: "M", removedAt: "2026-12-02T10:00:00Z" }),
    finding({ id: "f3", toothNo: 46, surface: null, finding: "Eksik" }),
  ];

  it("adds new findings and removes the ones no longer wanted, on that tooth only", () => {
    const wanted: FindingKey[] = [
      { surface: "O", finding: "Mevcut Dolgu" },
      { surface: "M", finding: "Çürük" }, // was removed before: found again
    ];
    expect(diffFindings(current, 16, wanted)).toEqual({
      add: [
        { toothNo: 16, surface: "O", finding: "Mevcut Dolgu" },
        { toothNo: 16, surface: "M", finding: "Çürük" },
      ],
      remove: ["f1"],
    });
  });

  it("changes nothing when the findings are the same", () => {
    expect(diffFindings(current, 16, [{ surface: "O", finding: "Çürük" }])).toEqual({ add: [], remove: [] });
  });
});
