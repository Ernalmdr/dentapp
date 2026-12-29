import "server-only";
import { and, asc, desc, eq, gt, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import {
  EARNINGS_PARTS,
  afterAccountDiscount,
  monthDays,
  sumEarnings,
  type EarningsBasis,
  type EarningsData,
  type EarningsLine,
  type EarningsLineDto,
  type EarningsPart,
} from "@/lib/earnings";
import { fromKurus } from "@/lib/money";
import { CHARGED_STATUSES } from "@/lib/patient-treatment-status";
import { canAccess } from "@/lib/permissions";
import { CLINIC_TIME_ZONE, dayRangeInstants } from "@/lib/reports";
import { isDentistMember } from "@/lib/team";
import { percentFrom } from "@/lib/percent";
import type { ClinicContext } from "./dal";
import { ForbiddenError } from "./errors";
import { memberInClinic } from "./scope";
import { getClinicSetting } from "./settings";

const month = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/);

export const earningsQuery = z.object({ month });
/** `dentistId` is empty for records without a dentist. */
export const earningsLinesQuery = z.object({ month, dentistId: z.string().max(100), part: z.enum(EARNINGS_PARTS) });
export const dentistRateInput = z.object({
  dentistId: z.string().min(1).max(100),
  percent: z.number().min(0).max(100).multipleOf(0.01),
  /** The month the rate starts; earlier months keep theirs. */
  month,
});

type Viewer = Pick<ClinicContext, "clinicId" | "role"> & { user: { id: string } };

/** Managers see everyone (null); a dentist sees only themselves; nobody else sees any. */
async function visibleDentist({ clinicId, role, user }: Viewer): Promise<string | null> {
  if (canAccess(role, "settings")) return null;
  const m = schema.member;
  const [row] = await db.select({ isDentist: m.isDentist }).from(m).where(and(eq(m.organizationId, clinicId), eq(m.userId, user.id)));
  if (!row || !isDentistMember(role, row.isDentist)) throw new ForbiddenError("Hakedişleri klinik yöneticileri ve hekimler görebilir.");
  return user.id;
}

/** The clinic's rule; refuses while the clinic does not use Hakediş. Rates already entered are kept. */
async function openRule(clinicId: string) {
  const rule = await getClinicSetting(clinicId, "earnings");
  if (!rule.enabled) throw new ForbiddenError("Hakediş bu klinikte kapalı. Yönetici, Ayarlar > Fatura ve Ödeme bölümünden açabilir.");
  return rule;
}

const patientName = sql<string>`${schema.patients.firstName} || ' ' || ${schema.patients.lastName}`;

/** Payments (refunds are negative rows). They are not tied to treatments, so KDV is taken at the clinic's default rate. */
async function collectedLines(clinicId: string, month: string, dentistId: string | null): Promise<EarningsLine[]> {
  const p = schema.payments;
  const { from, to } = monthDays(month);
  const [rows, billing] = await Promise.all([
    db
      .select({
        id: p.id,
        dentistId: p.dentistId,
        day: p.paidAt,
        patientId: p.patientId,
        patientName,
        description: p.method,
        amountKurus: p.amountKurus,
      })
      .from(p)
      .innerJoin(schema.patients, eq(schema.patients.id, p.patientId))
      .where(and(eq(p.clinicId, clinicId), gte(p.paidAt, from), lte(p.paidAt, to), dentistId ? eq(p.dentistId, dentistId) : undefined))
      .orderBy(asc(p.paidAt), asc(p.createdAt)),
    getClinicSetting(clinicId, "billing"),
  ]);
  const vatPercent = percentFrom(billing.defaultVat, 10);
  return rows.map((r) => ({ ...r, vatPercent }));
}

/** Treatments completed in the month, at their price after the invoice's and the account's discount. */
async function completedLines(clinicId: string, month: string, dentistId: string | null): Promise<EarningsLine[]> {
  const pt = schema.patientTreatments;
  const inv = schema.invoices;
  const item = schema.invoiceItems;
  const { from, to } = dayRangeInstants(monthDays(month));

  const invoiced = db
    .select({ treatmentId: item.patientTreatmentId, amountKurus: sql<number>`${item.netKurus} + ${item.vatKurus}`.as("invoiced_kurus") })
    .from(item)
    .innerJoin(inv, eq(inv.id, item.invoiceId))
    .where(and(eq(inv.clinicId, clinicId), eq(inv.status, "Kesildi")))
    .as("invoiced");
  const amount = sql<number>`coalesce(${invoiced.amountKurus}, ${pt.priceKurus})`.mapWith(Number);

  const rows = await db
    .select({
      id: pt.id,
      dentistId: pt.dentistId,
      day: sql<string>`to_char(${pt.completedAt} at time zone ${CLINIC_TIME_ZONE}, 'YYYY-MM-DD')`,
      patientId: pt.patientId,
      patientName,
      description: pt.name,
      amountKurus: amount,
      vatPercent: pt.vatPercent,
      discountKurus: schema.patientAccounts.discountKurus,
    })
    .from(pt)
    .innerJoin(schema.patients, eq(schema.patients.id, pt.patientId))
    .leftJoin(invoiced, eq(invoiced.treatmentId, pt.id))
    .leftJoin(schema.patientAccounts, eq(schema.patientAccounts.patientId, pt.patientId))
    .where(
      and(
        eq(pt.clinicId, clinicId),
        eq(pt.status, "Tamamlandı"),
        gte(pt.completedAt, from),
        lt(pt.completedAt, to),
        dentistId ? eq(pt.dentistId, dentistId) : undefined,
      ),
    )
    .orderBy(asc(pt.completedAt));

  // The account discount covers everything the patient was charged, so their total is needed to share it.
  const discounted = [...new Set(rows.filter((r) => r.discountKurus).map((r) => r.patientId))];
  const totals = discounted.length
    ? await db
        .select({ patientId: pt.patientId, value: sql<number>`sum(${amount})`.mapWith(Number) })
        .from(pt)
        .leftJoin(invoiced, eq(invoiced.treatmentId, pt.id))
        .where(and(eq(pt.clinicId, clinicId), inArray(pt.patientId, discounted), inArray(pt.status, [...CHARGED_STATUSES])))
        .groupBy(pt.patientId)
    : [];
  const charged = new Map(totals.map((t) => [t.patientId, t.value]));

  return rows.map(({ discountKurus, ...r }) => ({
    ...r,
    amountKurus: afterAccountDiscount(r.amountKurus, charged.get(r.patientId) ?? 0, discountKurus ?? 0),
  }));
}

/** Fees of the lab jobs fitted in the month. Read from the job, not from expenses: writing the expense is optional. */
async function labLines(clinicId: string, month: string, dentistId: string | null): Promise<EarningsLine[]> {
  const j = schema.labJobs;
  const { from, to } = monthDays(month);
  const rows = await db
    .select({
      id: j.id,
      dentistId: j.dentistId,
      day: sql<string>`${j.completedOn}`,
      patientId: j.patientId,
      patientName,
      description: j.description,
      amountKurus: sql<number>`${j.feeKurus}`,
    })
    .from(j)
    .innerJoin(schema.patients, eq(schema.patients.id, j.patientId))
    .where(
      and(eq(j.clinicId, clinicId), gte(j.completedOn, from), lte(j.completedOn, to), gt(j.feeKurus, 0), dentistId ? eq(j.dentistId, dentistId) : undefined),
    )
    .orderBy(asc(j.completedOn), asc(j.createdAt));
  return rows.map((r) => ({ ...r, vatPercent: 0 }));
}

const LINES: Record<EarningsBasis, typeof collectedLines> = { collected: collectedLines, completed: completedLines };

/** Each dentist's rate in the month: the latest one that started by then. */
async function ratesIn(clinicId: string, month: string): Promise<Map<string, number>> {
  const r = schema.dentistRates;
  const rows = await db
    .selectDistinctOn([r.dentistId], { dentistId: r.dentistId, percent: r.percent })
    .from(r)
    .where(and(eq(r.clinicId, clinicId), lte(r.validFrom, `${month}-01`)))
    .orderBy(r.dentistId, desc(r.validFrom));
  return new Map(rows.map((row) => [row.dentistId, row.percent]));
}

/** What each dentist earned in a month; a dentist who is not a manager gets only their own row. */
export async function getEarnings(viewer: Viewer, month: string): Promise<EarningsData> {
  const { clinicId } = viewer;
  const onlyDentist = await visibleDentist(viewer);
  const rule = await openRule(clinicId);
  const m = schema.member;
  const [lines, labs, rates, members] = await Promise.all([
    LINES[rule.basis](clinicId, month, onlyDentist),
    rule.deductLab ? labLines(clinicId, month, onlyDentist) : [],
    ratesIn(clinicId, month),
    db.select({ id: m.userId, role: m.role, isDentist: m.isDentist }).from(m).where(eq(m.organizationId, clinicId)),
  ]);

  const byDentist = Map.groupBy(lines, (l) => l.dentistId);
  const labOf = new Map<string | null, number>();
  for (const l of labs) labOf.set(l.dentistId, (labOf.get(l.dentistId) ?? 0) + l.amountKurus);
  // Someone who left the team or is no longer marked "Hekim" still shows for the months they worked.
  const ids = onlyDentist
    ? [onlyDentist]
    : [...new Set([...members.filter((x) => isDentistMember(x.role, x.isDentist)).map((x) => x.id), ...byDentist.keys(), ...labOf.keys()])];
  const userIds = ids.filter((id) => id !== null);
  const u = schema.user;
  const users = userIds.length ? await db.select({ id: u.id, name: u.name }).from(u).where(inArray(u.id, userIds)) : [];
  const names = new Map(users.map((x) => [x.id, x.name]));

  const dentists = ids.map((id) => {
    const percent = id ? (rates.get(id) ?? null) : null;
    const t = sumEarnings(byDentist.get(id) ?? [], labOf.get(id) ?? 0, percent, rule.deductVat);
    return {
      id,
      name: (id && names.get(id)) || "Hekim Belirtilmemiş",
      amount: fromKurus(t.amount),
      vat: fromKurus(t.vat),
      lab: fromKurus(t.lab),
      base: fromKurus(t.base),
      percent,
      earned: t.earned === null ? null : fromKurus(t.earned),
    };
  });
  dentists.sort((a, b) => Number(a.id === null) - Number(b.id === null) || a.name.localeCompare(b.name, "tr"));
  return { month, ...rule, canManage: onlyDentist === null, dentists };
}

/** The payments or treatments, or the lab jobs, behind one dentist's month. */
export async function listEarningsLines(viewer: Viewer, month: string, dentistId: string, part: EarningsPart): Promise<EarningsLineDto[]> {
  const onlyDentist = await visibleDentist(viewer);
  if (onlyDentist && onlyDentist !== dentistId) throw new ForbiddenError("Yalnızca kendi hakedişinizi görebilirsiniz.");
  const { basis } = await openRule(viewer.clinicId);
  const read = part === "lab" ? labLines : LINES[basis];
  const lines = await read(viewer.clinicId, month, dentistId || null);
  return lines
    .filter((l) => (l.dentistId ?? "") === dentistId)
    .map(({ amountKurus, ...l }) => ({ ...l, amount: fromKurus(amountKurus) }));
}

/** Sets a dentist's rate from a month on; saving the same month again corrects it. */
export async function setDentistRate(clinicId: string, { dentistId, percent, month }: z.infer<typeof dentistRateInput>, userId: string) {
  await openRule(clinicId);
  if (!(await memberInClinic(clinicId, dentistId))) throw new ForbiddenError("Seçilen hekim bu kliniğin üyesi değil.");
  const r = schema.dentistRates;
  await db
    .insert(r)
    .values({ clinicId, dentistId, percent, validFrom: `${month}-01`, createdBy: userId })
    .onConflictDoUpdate({ target: [r.clinicId, r.dentistId, r.validFrom], set: { percent, createdBy: userId, createdAt: new Date() } });
}
