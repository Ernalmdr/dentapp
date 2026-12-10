import { describe, expect, it } from "vitest";
import { hasConsent, summarizeConsents, type ConsentRecord } from "../consents";
import { consentFormParagraphs } from "../kvkk-texts";

// Newest first, as the API returns it.
const history: ConsentRecord[] = [
  { purpose: "reminders", granted: false, recordedAt: "2026-12-09T10:00:00.000Z" },
  { purpose: "education", granted: true, recordedAt: "2026-12-08T10:00:00.000Z" },
  { purpose: "reminders", granted: true, recordedAt: "2026-12-01T10:00:00.000Z" },
  { purpose: "notice", granted: true, recordedAt: "2026-12-01T09:00:00.000Z" },
];

describe("summarizeConsents", () => {
  it("takes the latest record per purpose and keeps the history", () => {
    const s = summarizeConsents(history);
    expect(s.noticeAt).toBe("2026-12-01T09:00:00.000Z");
    expect(hasConsent(s, "reminders")).toBe(false); // withdrawn after it was given
    expect(hasConsent(s, "education")).toBe(true);
    expect(hasConsent(s, "marketing")).toBe(false); // never asked
    expect(s.history).toHaveLength(4);
  });

  it("has no notice or consent for a new patient", () => {
    const s = summarizeConsents([]);
    expect(s.noticeAt).toBeNull();
    expect(s.current).toEqual({});
  });
});

describe("consentFormParagraphs", () => {
  it("ticks only the purposes currently consented to", () => {
    const lines = consentFormParagraphs(summarizeConsents(history)).slice(1);
    expect(lines.map((l) => l[0])).toEqual(["☐", "☒", "☐"]);
  });
});
