import { describe, expect, it } from "vitest";
import {
  DISEASES,
  EMPTY_ANSWERS,
  anamnesisAnswers,
  anamnesisRisk,
  changedSections,
  criticalItems,
  isSectionComplete,
  monthsSince,
  type AnamnesisAnswers,
} from "../anamnesis";

const NOW = new Date("2026-12-22T10:00:00Z");
const RECENT = "2026-12-01T10:00:00Z";
const no = "no" as const;

const HEALTHY: AnamnesisAnswers = {
  ...EMPTY_ANSWERS,
  allergies: { answer: no, items: [] },
  medications: { answer: no, items: [], bloodThinner: { answer: no, name: "", note: "" } },
  diseases: Object.fromEntries(DISEASES.map((d) => [d.key, { answer: no, detail: "" }])) as AnamnesisAnswers["diseases"],
  surgeries: { answer: no, items: [] },
  habits: { smoking: { answer: no, frequency: null, amount: "" }, alcohol: { answer: no, frequency: null, amount: "" }, other: { answer: no, detail: "" } },
};
const allergy = (kind: "penicillin" | "food", severity: "mild" | "severe") => ({ kind, name: "", reaction: "", severity, note: "" });

describe("anamnesisRisk", () => {
  it("is empty until something is saved, then incomplete until every required section is answered", () => {
    expect(anamnesisRisk({ answers: EMPTY_ANSWERS, updatedAt: null }, "Erkek", NOW).level).toBe("empty");
    expect(anamnesisRisk({ answers: EMPTY_ANSWERS, updatedAt: RECENT }, "Erkek", NOW).level).toBe("incomplete");
    expect(anamnesisRisk({ answers: HEALTHY, updatedAt: RECENT }, "Erkek", NOW).level).toBe("clear");
  });

  it("requires the women's questions unless the patient is a man", () => {
    expect(anamnesisRisk({ answers: HEALTHY, updatedAt: RECENT }, "Kadın", NOW).level).toBe("incomplete");
    const answered = { ...HEALTHY, women: { ...HEALTHY.women, pregnant: no, breastfeeding: no } };
    expect(anamnesisRisk({ answers: answered, updatedAt: RECENT }, "Kadın", NOW).level).toBe("clear");
  });

  it("goes stale after six months without losing the critical level", () => {
    const answers = { ...HEALTHY, medications: { ...HEALTHY.medications, bloodThinner: { answer: "yes" as const, name: "Varfarin", note: "" } } };
    expect(anamnesisRisk({ answers, updatedAt: "2026-06-22T09:00:00Z" }, "Erkek", NOW)).toMatchObject({ level: "critical", isStale: true });
    expect(anamnesisRisk({ answers, updatedAt: "2026-06-23T09:00:00Z" }, "Erkek", NOW).isStale).toBe(false);
  });
});

describe("criticalItems", () => {
  it("always flags penicillin, but a food allergy only when severe", () => {
    const withItems = (...items: AnamnesisAnswers["allergies"]["items"]) => criticalItems({ ...HEALTHY, allergies: { answer: "yes", items } }).map((c) => c.label);
    expect(withItems(allergy("penicillin", "mild"), allergy("food", "mild"))).toEqual(["Penisilin Alerjisi"]);
    expect(withItems(allergy("food", "severe"))).toEqual(["Besin Alerjisi"]);
  });

  it("ignores entries left behind after the answer became no", () => {
    expect(criticalItems({ ...HEALTHY, allergies: { answer: no, items: [allergy("penicillin", "severe")] } })).toEqual([]);
  });
});

describe("sections", () => {
  it("is not complete when yes has no entry", () => {
    expect(isSectionComplete({ ...HEALTHY, allergies: { answer: "yes", items: [] } }, "allergies")).toBe(false);
    expect(isSectionComplete({ ...HEALTHY, surgeries: { answer: "yes", items: [{ name: "", date: "2015", note: "" }] } }, "surgeries")).toBe(false);
  });

  it("lists the changed sections, whatever key order the database returns", () => {
    const reordered = Object.fromEntries(Object.entries(HEALTHY).reverse());
    expect(changedSections(HEALTHY, anamnesisAnswers.parse(reordered))).toEqual([]);
    expect(changedSections(EMPTY_ANSWERS, { ...EMPTY_ANSWERS, surgeries: { answer: no, items: [] } })).toEqual(["surgeries"]);
  });

  it("counts full months", () => {
    expect(monthsSince("2026-04-14T13:05:00Z", NOW)).toBe(8);
    expect(monthsSince("2026-11-30T10:00:00Z", NOW)).toBe(0);
  });
});
