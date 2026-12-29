import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

// Hekim hakedişi against a real Postgres: both rules, rates per month and who may see whom.

const CLINIC = "earn-test-clinic";
const [OWNER, BORA, SEK] = ["earn-test-owner", "earn-test-bora", "earn-test-sek"];
const viewer = (id: string, role: string) => ({ clinicId: CLINIC, role, user: { id } });
const manager = viewer(OWNER, "owner");
const bora = viewer(BORA, "hekim");

async function load() {
  const { db, schema } = await import("@/db");
  return { db, schema, ...(await import("@/lib/server/earnings")), ...(await import("@/lib/server/settings")) };
}

async function cleanUp() {
  const { db, schema } = await load();
  await db.delete(schema.organization).where(eq(schema.organization.id, CLINIC));
  for (const id of [OWNER, BORA, SEK]) await db.delete(schema.user).where(eq(schema.user.id, id));
}

beforeAll(async () => {
  await cleanUp();
  const { db, schema, saveClinicSettings } = await load();
  await db.insert(schema.user).values([
    { id: OWNER, name: "Ana", email: "ana@earn.test" },
    { id: BORA, name: "Bora", email: "bora@earn.test" },
    { id: SEK, name: "Seda", email: "seda@earn.test" },
  ]);
  await db.insert(schema.organization).values({ id: CLINIC, name: "Hakediş", slug: CLINIC });
  await saveClinicSettings(CLINIC, "earnings", { enabled: true, basis: "collected", deductVat: true, deductLab: true }, OWNER);
  await db.insert(schema.member).values([
    { id: "earn-test-m1", organizationId: CLINIC, userId: OWNER, role: "owner" },
    { id: "earn-test-m2", organizationId: CLINIC, userId: BORA, role: "hekim" },
    { id: "earn-test-m3", organizationId: CLINIC, userId: SEK, role: "sekreter" },
  ]);
  const [patient] = await db
    .insert(schema.patients)
    .values({ clinicId: CLINIC, hsNo: "E-1", firstName: "Pelin", lastName: "Er", gender: "Kadın", birthDate: "1990-01-01", tcNo: "1", phone: "0" })
    .returning();

  const payment = (paidAt: string, amountKurus: number, dentistId: string | null) => ({ clinicId: CLINIC, patientId: patient.id, paidAt, amountKurus, method: "Nakit" as const, dentistId });
  await db.insert(schema.payments).values([
    payment("2026-02-01", 110_000, BORA),
    payment("2026-02-28", -11_000, BORA), // refund
    payment("2026-03-01", 220_000, BORA),
    payment("2026-02-10", 50_000, null),
  ]);

  const treatment = (completedAt: string | null, priceKurus: number, dentistId: string) => ({
    clinicId: CLINIC, patientId: patient.id, dentistId, name: "Dolgu", priceKurus, vatPercent: 10,
    status: completedAt ? ("Tamamlandı" as const) : ("Onaylandı" as const), completedAt: completedAt ? new Date(completedAt) : null,
  });
  const [invoiced] = await db
    .insert(schema.patientTreatments)
    .values([
      treatment("2026-02-01T00:30:00+03:00", 220_000, BORA), // 31 January in UTC, February in the clinic
      treatment("2026-02-15T10:00:00+03:00", 100_000, OWNER),
      treatment(null, 190_000, BORA), // agreed, not done yet: only takes its part of the discount
    ])
    .returning();
  // 50% off on the invoice: 1.100 ₺ of the 2.200 ₺ is charged. A cancelled invoice must not count.
  const invoice = (number: string, status: "Kesildi" | "İptal") => ({ clinicId: CLINIC, patientId: patient.id, number, status, issuedAt: "2026-02-02", totalKurus: 110_000, buyerName: "P" });
  const invoices = await db.insert(schema.invoices).values([invoice("F-1", "İptal"), invoice("F-2", "Kesildi")]).returning();
  await db.insert(schema.invoiceItems).values(
    invoices.map((i) => ({
      invoiceId: i.id, patientTreatmentId: invoiced.id, description: "Dolgu", grossKurus: 220_000, discountPercent: 50, discountKurus: 110_000,
      withholdingKurus: 0, netKurus: 100_000, vatPercent: 10, vatKurus: 10_000, totalKurus: 110_000,
    })),
  );
  const [lab] = await db.insert(schema.suppliers).values({ clinicId: CLINIC, name: "Lab" }).returning();
  const labJob = (completedOn: string | null, feeKurus: number | null, dentistId: string) => ({ clinicId: CLINIC, patientId: patient.id, supplierId: lab.id, dentistId, description: "Kron", feeKurus, completedOn });
  await db.insert(schema.labJobs).values([
    labJob("2026-02-28", 20_000, BORA),
    labJob("2026-02-20", null, BORA), // fee not known yet
    labJob(null, 70_000, BORA), // still open
    labJob("2026-03-01", 30_000, BORA),
  ]);
  // 10% of the 4.000 ₺ charged in total (1.100 + 1.000 + 1.900).
  await db.insert(schema.patientAccounts).values({ patientId: patient.id, discountKurus: 40_000 });
});

afterAll(cleanUp);

describe("getEarnings", () => {
  it("shares what was collected, net of refunds, KDV and lab fees, at the month's rate", async () => {
    const { getEarnings, setDentistRate } = await load();
    await setDentistRate(CLINIC, { dentistId: BORA, percent: 30, month: "2026-01" }, OWNER);
    await setDentistRate(CLINIC, { dentistId: BORA, percent: 40, month: "2026-01" }, OWNER); // corrects the same month
    await setDentistRate(CLINIC, { dentistId: BORA, percent: 37.5, month: "2026-03" }, OWNER);

    const feb = await getEarnings(manager, "2026-02");
    expect(feb).toMatchObject({ enabled: true, basis: "collected", deductVat: true, deductLab: true, canManage: true });
    expect(feb.dentists).toEqual([
      { id: OWNER, name: "Ana", amount: 0, vat: 0, lab: 0, base: 0, percent: null, earned: null },
      { id: BORA, name: "Bora", amount: 990, vat: 90, lab: 200, base: 700, percent: 40, earned: 280 },
      { id: null, name: "Hekim Belirtilmemiş", amount: 500, vat: 45.45, lab: 0, base: 454.55, percent: null, earned: null },
    ]);
    // The raise in March leaves February as it was, and there is no rate before January.
    const boraIn = async (month: string) => (await getEarnings(manager, month)).dentists.find((d) => d.id === BORA);
    expect(await boraIn("2026-03")).toMatchObject({ amount: 2200, lab: 300, base: 1700, percent: 37.5, earned: 637.5 });
    expect(await boraIn("2025-12")).toMatchObject({ percent: null, earned: null });
  });

  it("shares completed treatments after both discounts when the clinic chooses so", async () => {
    const { getEarnings, listEarningsLines, saveClinicSettings } = await load();
    await saveClinicSettings(CLINIC, "earnings", { enabled: true, basis: "completed", deductVat: false, deductLab: false }, OWNER);
    const { dentists } = await getEarnings(manager, "2026-02");
    expect(dentists).toEqual([
      { id: OWNER, name: "Ana", amount: 900, vat: 0, lab: 0, base: 900, percent: null, earned: null },
      { id: BORA, name: "Bora", amount: 990, vat: 0, lab: 0, base: 990, percent: 40, earned: 396 },
    ]);
    expect(await listEarningsLines(manager, "2026-02", BORA, "income")).toMatchObject([{ day: "2026-02-01", patientName: "Pelin Er", description: "Dolgu", amount: 990 }]);
    await saveClinicSettings(CLINIC, "earnings", { enabled: true, basis: "collected", deductVat: true, deductLab: true }, OWNER);
  });

  it("shows a dentist only themselves and other staff nothing", async () => {
    const { getEarnings, listEarningsLines } = await load();
    const own = await getEarnings(bora, "2026-02");
    expect(own.canManage).toBe(false);
    expect(own.dentists.map((d) => d.id)).toEqual([BORA]);
    expect(await listEarningsLines(bora, "2026-02", BORA, "income")).toHaveLength(2);
    await expect(listEarningsLines(bora, "2026-02", OWNER, "income")).rejects.toThrow("kendi");
    await expect(listEarningsLines(bora, "2026-02", "", "income")).rejects.toThrow("kendi");
    await expect(getEarnings(viewer(SEK, "sekreter"), "2026-02")).rejects.toThrow();
  });

  it("lists the records without a dentist for managers", async () => {
    const { listEarningsLines } = await load();
    expect(await listEarningsLines(manager, "2026-02", "", "income")).toMatchObject([{ dentistId: null, amount: 500 }]);
  });

  it("lists the lab jobs behind the deduction, only to their dentist", async () => {
    const { listEarningsLines } = await load();
    expect(await listEarningsLines(bora, "2026-02", BORA, "lab")).toMatchObject([{ day: "2026-02-28", description: "Kron", amount: 200 }]);
    await expect(listEarningsLines(bora, "2026-02", OWNER, "lab")).rejects.toThrow("kendi");
  });

  it("refuses a rate for someone outside the clinic", async () => {
    const { setDentistRate } = await load();
    await expect(setDentistRate(CLINIC, { dentistId: "nobody", percent: 40, month: "2026-02" }, OWNER)).rejects.toThrow("üyesi değil");
  });

  it("is closed until the clinic turns it on, and keeps the rates meanwhile", async () => {
    const { db, schema, getEarnings, listEarningsLines, setDentistRate, saveClinicSettings, getClinicSetting } = await load();
    const rule = await getClinicSetting(CLINIC, "earnings");
    await db.delete(schema.clinicSettings).where(eq(schema.clinicSettings.clinicId, CLINIC));
    await expect(getEarnings(manager, "2026-02")).rejects.toThrow("kapalı");
    await expect(listEarningsLines(bora, "2026-02", BORA, "income")).rejects.toThrow("kapalı");
    await expect(setDentistRate(CLINIC, { dentistId: BORA, percent: 1, month: "2026-01" }, OWNER)).rejects.toThrow("kapalı");
    await saveClinicSettings(CLINIC, "earnings", rule, OWNER);
    expect((await getEarnings(bora, "2026-02")).dentists).toMatchObject([{ percent: 40 }]);
  });
});
