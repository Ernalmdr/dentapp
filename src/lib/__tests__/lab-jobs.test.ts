import { describe, expect, it } from "vitest";
import { labStatus, missesVisit, sortLabJobs, type LabShipment } from "../lab-jobs";

const today = "2026-12-27";
const trip = (dueOn: string, receivedOn: string | null = null): LabShipment => ({ id: dueOn, stage: "Bitim", sentOn: "2026-12-01", dueOn, receivedOn });
const job = (shipments: LabShipment[], completedOn: string | null = null) => ({ shipments, completedOn });

describe("labStatus", () => {
  it("follows the latest trip", () => {
    expect(labStatus(job([trip("2026-12-27")]), today)).toBe("Laboratuvarda");
    expect(labStatus(job([trip("2026-12-26")]), today)).toBe("Gecikti");
    expect(labStatus(job([trip("2026-12-20", "2026-12-26")]), today)).toBe("Klinikte");
    expect(labStatus(job([trip("2026-12-10", "2026-12-10"), trip("2027-01-05")]), today)).toBe("Laboratuvarda");
    expect(labStatus(job([trip("2026-12-20", "2026-12-26")], "2026-12-27"), today)).toBe("Tamamlandı");
  });
});

describe("missesVisit", () => {
  it("warns when the work is due on the day of the visit or later", () => {
    expect(missesVisit(job([trip("2026-12-29")]), "2026-12-30", today)).toBe(false);
    expect(missesVisit(job([trip("2026-12-30")]), "2026-12-30", today)).toBe(true);
    expect(missesVisit(job([trip("2027-01-02")]), "2026-12-30", today)).toBe(true);
  });
  it("warns about late work whatever the visit's day, and never about work that is back", () => {
    expect(missesVisit(job([trip("2026-12-26")]), "2027-02-01", today)).toBe(true);
    expect(missesVisit(job([trip("2027-01-02", "2026-12-27")]), "2026-12-30", today)).toBe(false);
  });
});

describe("sortLabJobs", () => {
  it("puts the earliest due at the lab first and the finished last", () => {
    const [done, back, later, late] = [job([trip("2026-12-01", "2026-12-01")], "2026-12-02"), job([trip("2026-12-20", "2026-12-20")]), job([trip("2027-01-05")]), job([trip("2026-12-20")])];
    expect(sortLabJobs([done, back, later, late])).toEqual([late, later, back, done]);
  });
});
