import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

// Raporlar totals against a real Postgres: distinct patients, dentist filter, clinic separation.
// Needs a migrated database (see clinic-isolation.itest.ts).

const CLINIC = "report-test-clinic";
const OTHER = "report-test-other";
const [ANA, BORA] = ["report-test-ana", "report-test-bora"];
const RANGE = { from: "2026-01-01", to: "2026-03-15" };

async function load() {
  const { db, schema } = await import("@/db");
  const { getReport, parseReportQuery } = await import("@/lib/server/reports");
  return { db, schema, getReport, parseReportQuery };
}

async function cleanUp() {
  const { db, schema } = await load();
  for (const id of [CLINIC, OTHER]) await db.delete(schema.organization).where(eq(schema.organization.id, id));
  for (const id of [ANA, BORA]) await db.delete(schema.user).where(eq(schema.user.id, id));
}

beforeAll(async () => {
  await cleanUp();
  const { db, schema } = await load();
  await db.insert(schema.user).values([
    { id: ANA, name: "Ana", email: "ana@report.test", specialty: "Endodonti" },
    { id: BORA, name: "Bora", email: "bora@report.test" },
  ]);
  await db.insert(schema.organization).values([
    { id: CLINIC, name: "Rapor", slug: CLINIC },
    { id: OTHER, name: "Diğer", slug: OTHER },
  ]);
  await db.insert(schema.member).values([
    { id: "report-test-m1", organizationId: CLINIC, userId: ANA, role: "owner" },
    { id: "report-test-m2", organizationId: CLINIC, userId: BORA, role: "hekim" },
  ]);
  const patient = (clinicId: string, n: number) => ({
    clinicId, hsNo: `R-${n}`, firstName: "P", lastName: String(n), gender: "Kadın" as const, birthDate: "1990-01-01", tcNo: String(n), phone: "0",
  });
  const [p1, p2] = await db.insert(schema.patients).values([patient(CLINIC, 1), patient(CLINIC, 2)]).returning();
  const [x] = await db.insert(schema.patients).values([patient(OTHER, 1)]).returning();

  const appointment = (startsAt: string, patientId: string | null, dentistId: string | null, over = {}) => ({
    clinicId: CLINIC, patientId, patientName: "P", dentistId, dentist: "D", treatment: "T", startsAt: new Date(startsAt), ...over,
  });
  await db.insert(schema.appointments).values([
    appointment("2026-01-10T09:00:00+03:00", p1.id, ANA),
    appointment("2026-02-01T00:30:00+03:00", p1.id, BORA), // 31 January in UTC, February in the clinic
    appointment("2026-02-05T09:00:00+03:00", null, null), // walk-in, no linked patient or dentist
    appointment("2026-02-06T09:00:00+03:00", p2.id, ANA, { status: "İptal" }),
    appointment("2026-03-16T00:00:00+03:00", p2.id, ANA), // the day after the range
    appointment("2026-02-05T09:00:00+03:00", x.id, ANA, { clinicId: OTHER }),
  ]);
  const treatment = (name: string, completedAt: string, patientId: string, dentistId: string) => ({
    clinicId: CLINIC, patientId, dentistId, name, priceKurus: 100, status: "Tamamlandı" as const, completedAt: new Date(completedAt),
  });
  await db.insert(schema.patientTreatments).values([
    treatment("Kanal Tedavisi (Tek Kanal)", "2026-01-10T10:00:00+03:00", p1.id, ANA),
    treatment("Kanal Tedavisi (İki Kanal)", "2026-03-15T23:30:00+03:00", p2.id, ANA),
    { ...treatment("Dolgu", "2026-01-10T10:00:00+03:00", p1.id, ANA), status: "Planlandı" as const, completedAt: null },
  ]);
  const payment = (paidAt: string, amountKurus: number, method: "Nakit" | "Kredi Kartı", dentistId: string | null) => ({
    clinicId: CLINIC, patientId: p1.id, paidAt, amountKurus, method, dentistId,
  });
  await db.insert(schema.payments).values([
    payment("2026-01-01", 10_050, "Nakit", ANA),
    payment("2026-03-15", 30_000, "Kredi Kartı", null),
    payment("2026-03-16", 99_999, "Nakit", ANA),
    { ...payment("2026-02-01", 77_777, "Nakit", ANA), clinicId: OTHER, patientId: x.id },
  ]);
});

afterAll(cleanUp);

describe("getReport", () => {
  it("counts the clinic's records in the range", async () => {
    const { getReport } = await load();
    const r = await getReport(CLINIC, RANGE);
    expect(r).toMatchObject({ patients: 2, appointments: 3, treatments: 2, collected: 400.5, unit: "month", firstSteps: null });
    expect(r.series.map((s) => [s.patients, s.appointments, s.collected])).toEqual([
      [1, 1, 100.5],
      [1, 2, 0],
      [1, 0, 300],
    ]);
    expect(r.distribution).toEqual([{ name: "Kanal Tedavisi", value: 2, percentage: 100 }]);
    expect(r.methods).toEqual([
      { method: "Kredi Kartı", amount: 300 },
      { method: "Nakit", amount: 100.5 },
    ]);
    // Rows without a dentist are listed, so the table adds up to the totals.
    expect(r.dentists).toEqual([
      { id: ANA, name: "Ana", specialty: "Endodonti", isOwner: true, patients: 2, treatments: 2, appointments: 1, collected: 100.5 },
      { id: BORA, name: "Bora", specialty: "Diş Hekimi", isOwner: false, patients: 1, treatments: 0, appointments: 1, collected: 0 },
      { id: null, name: "Hekim Belirtilmemiş", specialty: null, isOwner: false, patients: 0, treatments: 0, appointments: 1, collected: 300 },
    ]);
  });

  it("narrows everything to one dentist", async () => {
    const { getReport } = await load();
    const r = await getReport(CLINIC, { ...RANGE, dentistId: BORA });
    expect(r).toMatchObject({ patients: 1, appointments: 1, treatments: 0, collected: 0, distribution: [], methods: [] });
    expect(r.dentists.map((d) => d.id)).toEqual([BORA]);
  });

  it("tells an empty range from a clinic without any records", async () => {
    const { db, schema, getReport } = await load();
    expect((await getReport(CLINIC, { from: "2025-01-01", to: "2025-01-31" })).firstSteps).toBeNull();
    await db.delete(schema.appointments).where(eq(schema.appointments.clinicId, OTHER));
    await db.delete(schema.payments).where(eq(schema.payments.clinicId, OTHER));
    expect((await getReport(OTHER, RANGE)).firstSteps).toEqual({ clinicInfo: false, patient: true, appointment: false });
  });
});

describe("getDashboard", () => {
  it("lists the setup steps only for members who can finish them", async () => {
    const { getDashboard } = await import("@/lib/server/reports");
    expect((await getDashboard(CLINIC, "owner")).setup).toMatchObject({ patient: true, appointment: true });
    expect((await getDashboard(CLINIC, "asistan")).setup).toBeNull();
  });
});

describe("report access", () => {
  it("is off for dentists until their own clinic opens it", async () => {
    const { canAccess } = await import("@/lib/permissions");
    const { getClinicSetting, saveClinicSettings } = await import("@/lib/server/settings");
    const dentistSees = async (clinicId: string) => canAccess("hekim", "report", await getClinicSetting(clinicId, "access"));
    expect(await dentistSees(CLINIC)).toBe(false);
    await saveClinicSettings(CLINIC, "access", { dentistReports: true, secretaryConsentPhotos: false }, ANA);
    expect(await dentistSees(CLINIC)).toBe(true);
    expect(await dentistSees(OTHER)).toBe(false);
  });
});

describe("parseReportQuery", () => {
  const now = new Date("2026-12-20T09:00:00Z");
  it("defaults to the last 6 months and ends today at the latest", async () => {
    const { parseReportQuery } = await load();
    expect(parseReportQuery(new URLSearchParams(), now)).toEqual({ from: "2026-07-01", to: "2026-12-20" });
    expect(parseReportQuery(new URLSearchParams({ from: "2026-12-01", to: "2027-01-31" }), now).to).toBe("2026-12-20");
  });
  it("rejects bad dates and ranges", async () => {
    const { parseReportQuery } = await load();
    for (const q of ["from=x", "from=2026-02-30", "from=2020-01-01", "from=2026-12-05&to=2026-12-01"])
      expect(() => parseReportQuery(new URLSearchParams(q), now)).toThrow();
  });
});
