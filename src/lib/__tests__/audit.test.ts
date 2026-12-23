import { describe, expect, it } from "vitest";
import { RECORD_LABELS, describeRequest, groupVisits, resourceLabel, routesOfRecord } from "../audit";

const P = "0b6c8f8e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
const N = "9f8e7d6c-5b4a-4321-8fed-cba987654321";

describe("describeRequest", () => {
  it("logs reads of a patient's records with the patient", () => {
    expect(describeRequest("GET", `/api/patients/${P}/notes`)).toEqual({
      action: "view",
      resource: "/api/patients/:id/notes",
      recordId: P,
      patientId: P,
    });
  });

  it("logs writes everywhere, keyed by the first id", () => {
    expect(describeRequest("DELETE", `/api/patients/${P}/notes/${N}`)).toMatchObject({ action: "delete", patientId: P, recordId: P });
    expect(describeRequest("PATCH", `/api/stock/${N}`)).toEqual({ action: "update", resource: "/api/stock/:id", recordId: N, patientId: null });
    expect(describeRequest("POST", "/api/appointments")).toMatchObject({ action: "create", recordId: null });
  });

  it("takes the patient from the query for image lists", () => {
    expect(describeRequest("GET", `http://x/api/images?patientId=${P}`)).toMatchObject({ action: "view", patientId: P });
  });

  it("logs the clinic-wide export", () => {
    expect(describeRequest("GET", "/api/export?modules=patients")).toMatchObject({ action: "view", resource: "/api/export" });
  });

  it("does not log ordinary reads or notification bookkeeping", () => {
    expect(describeRequest("GET", "/api/appointments?from=2026-12-01")).toBeNull();
    expect(describeRequest("GET", "/api/stock")).toBeNull();
    expect(describeRequest("POST", "/api/notifications/read")).toBeNull();
    expect(describeRequest("OPTIONS", "/api/patients")).toBeNull();
  });

  it("ignores a patientId that is not a uuid", () => {
    expect(describeRequest("GET", "/api/images?patientId=abc")).toMatchObject({ patientId: null });
  });
});

describe("groupVisits", () => {
  const entry = (second: number, over = {}) => ({
    action: "view" as const,
    patientId: P as string | null,
    userName: "Ayşe",
    createdAt: new Date(Date.UTC(2026, 11, 23, 9, 0, second)).toISOString(),
    ...over,
  });
  const sizes = (entries: ReturnType<typeof entry>[]) => groupVisits(entries).map((g) => g.length);

  it("puts the reads of one page opening together", () => {
    expect(sizes([entry(31), entry(30), entry(30)])).toEqual([3]);
  });

  it("keeps later visits, other users, other patients and writes apart", () => {
    expect(sizes([entry(50), entry(30)])).toEqual([1, 1]);
    expect(sizes([entry(30), entry(30, { userName: "Mehmet" })])).toEqual([1, 1]);
    expect(sizes([entry(30), entry(30, { patientId: N })])).toEqual([1, 1]);
    expect(sizes([entry(30), entry(30, { action: "update" }), entry(30)])).toEqual([1, 1, 1]);
    expect(sizes([entry(30, { patientId: null }), entry(30, { patientId: null })])).toEqual([1, 1]);
  });
});

describe("resourceLabel", () => {
  it("names known routes in Turkish and falls back to the route", () => {
    expect(resourceLabel("/api/patients/:id/notes")).toBe("Hasta notları");
    expect(resourceLabel("/api/settings/klinik")).toBe("Ayarlar");
    expect(resourceLabel("/api/yeni")).toBe("/api/yeni");
  });
});

describe("record filter", () => {
  it("covers every route shown under the same name", () => {
    expect(RECORD_LABELS.filter((l) => l === "Randevu")).toHaveLength(1);
    expect(routesOfRecord("Randevu")).toEqual({ routes: ["/api/appointments", "/api/appointments/:id"], settings: false });
    expect(routesOfRecord("Ayarlar")).toEqual({ routes: [], settings: true });
    for (const label of RECORD_LABELS) expect(routesOfRecord(label).routes.every((r) => resourceLabel(r) === label)).toBe(true);
  });
});
