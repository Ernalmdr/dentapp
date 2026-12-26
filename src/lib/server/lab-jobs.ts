import "server-only";
import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, min } from "drizzle-orm";
import { z } from "zod";
import { db, schema, type Tx } from "@/db";
import { sortLabJobs, type LabJob, type LabShipment } from "@/lib/lab-jobs";
import { fromKurus, toKurus } from "@/lib/money";
import { dayRangeInstants } from "@/lib/reports";
import { ConflictError } from "./errors";
import { getClinicSetting } from "./settings";
import { patientInClinic, todayInClinic } from "./scope";
import { ensureSupplier, optionalText } from "./suppliers";
import { findClinicMember } from "./team";

const { labJobs: j, labShipments: s, suppliers, patients: p, appointments: a, expenses: e } = schema;

/** Finished jobs shown in the list; open ones are always all shown. */
const COMPLETED_LIMIT = 200;
/** Appointments the patient is still expected at. */
const UPCOMING = ["Bekliyor", "Devam Ediyor"] as const;

const jobFields = {
  lab: z.string().trim().min(1).max(200),
  dentistId: z.string().min(1).max(100).nullable().optional(),
  description: z.string().trim().min(1).max(300),
  fee: z.number().nonnegative().max(10_000_000).nullable().optional(),
  notes: optionalText(2000),
};
const shipmentFields = {
  stage: z.string().trim().min(1).max(100),
  sentOn: z.iso.date(),
  dueOn: z.iso.date(),
};
const DUE_BEFORE_SENT = "Beklenen tarih, gönderim tarihinden önce olamaz.";

export const labShipmentInput = z.object(shipmentFields);
export const labJobInput = z.object({ patientId: z.uuid(), ...jobFields, ...shipmentFields });
type JobRow = typeof j.$inferSelect;
/** The same category Gider Kartı offers. */
const EXPENSE_CATEGORY = "Laboratuvar & Protez";
/** Any part of a job. Shipment fields change its latest trip; a null receivedOn or completedOn takes that step back. */
export const labJobUpdate = z
  .object({ ...jobFields, notes: z.string().trim().max(2000).nullable(), ...shipmentFields, receivedOn: z.iso.date().nullable(), completedOn: z.iso.date().nullable() })
  .partial();

const inClinic = (clinicId: string, id: string) => and(eq(j.clinicId, clinicId), eq(j.id, id));

async function assertDentist(clinicId: string, dentistId: string | null | undefined) {
  if (dentistId && !(await findClinicMember(clinicId, { userId: dentistId }))) {
    throw new ConflictError("Seçilen hekim bu kliniğin ekibinde değil.");
  }
}

function assertDates({ sentOn, dueOn, receivedOn }: Pick<LabShipment, "sentOn" | "dueOn"> & { receivedOn?: string | null }) {
  if (dueOn < sentOn) throw new ConflictError(DUE_BEFORE_SENT);
  if (receivedOn && receivedOn < sentOn) throw new ConflictError("Geliş tarihi, gönderim tarihinden önce olamaz.");
}

/** The clinic's jobs: one patient's (all of them), the open ones, or the latest finished ones. */
export async function listLabJobs(
  clinicId: string,
  filter: { patientId?: string; completed?: boolean },
  { showFee }: { showFee: boolean },
): Promise<LabJob[]> {
  const rows = await db
    .select({ job: j, lab: suppliers.name, firstName: p.firstName, lastName: p.lastName, dentistName: schema.user.name })
    .from(j)
    .innerJoin(suppliers, eq(suppliers.id, j.supplierId))
    .innerJoin(p, eq(p.id, j.patientId))
    .leftJoin(schema.user, eq(schema.user.id, j.dentistId))
    .where(
      and(
        eq(j.clinicId, clinicId),
        filter.patientId ? eq(j.patientId, filter.patientId) : filter.completed ? isNotNull(j.completedOn) : isNull(j.completedOn),
      ),
    )
    .orderBy(desc(j.completedOn), desc(j.createdAt))
    .limit(filter.completed ? COMPLETED_LIMIT : Number.MAX_SAFE_INTEGER);
  if (rows.length === 0) return [];

  const today = todayInClinic();
  const [shipments, visits] = await Promise.all([
    db
      .select()
      .from(s)
      .where(and(eq(s.clinicId, clinicId), inArray(s.jobId, rows.map((r) => r.job.id))))
      .orderBy(asc(s.seq)),
    db
      .select({ patientId: a.patientId, at: min(a.startsAt) })
      .from(a)
      .where(
        and(
          eq(a.clinicId, clinicId),
          inArray(a.patientId, [...new Set(rows.map((r) => r.job.patientId))]),
          gte(a.startsAt, dayRangeInstants({ from: today, to: today }).from),
          inArray(a.status, [...UPCOMING]),
        ),
      )
      .groupBy(a.patientId),
  ]);
  const shipmentsOf = Map.groupBy(shipments, (row) => row.jobId);
  const visitOf = new Map(visits.map((v) => [v.patientId, v.at]));

  return sortLabJobs(
    rows.map(({ job, lab, firstName, lastName, dentistName }) => ({
      id: job.id,
      patientId: job.patientId,
      patientName: `${firstName} ${lastName}`,
      lab,
      dentistId: job.dentistId,
      dentistName,
      description: job.description,
      ...(showFee ? { fee: job.feeKurus === null ? null : fromKurus(job.feeKurus), hasExpense: job.expenseId !== null } : {}),
      notes: job.notes,
      completedOn: job.completedOn,
      shipments: (shipmentsOf.get(job.id) ?? []).map(({ id, stage, sentOn, dueOn, receivedOn }) => ({ id, stage, sentOn, dueOn, receivedOn })),
      nextAppointment: visitOf.get(job.patientId)?.toISOString() ?? null,
    })),
  );
}

/** Records work sent to a lab; false when the patient is not the clinic's. */
export async function createLabJob(clinicId: string, input: z.infer<typeof labJobInput>, userId: string): Promise<boolean> {
  assertDates(input);
  if (!(await patientInClinic(clinicId, input.patientId))) return false;
  await assertDentist(clinicId, input.dentistId);
  await db.transaction(async (tx) => {
    const supplier = await ensureSupplier(tx, clinicId, input.lab);
    const [job] = await tx
      .insert(j)
      .values({
        clinicId,
        patientId: input.patientId,
        supplierId: supplier.id,
        dentistId: input.dentistId,
        description: input.description,
        feeKurus: input.fee == null ? null : toKurus(input.fee),
        notes: input.notes,
        createdBy: userId,
      })
      .returning({ id: j.id });
    await tx.insert(s).values({ clinicId, jobId: job.id, seq: 1, stage: input.stage, sentOn: input.sentOn, dueOn: input.dueOn });
  });
  return true;
}

/**
 * Keeps the fee's expense in step with the job. It is written once, when a job with a fee is completed (or a
 * completed one gets its fee), and follows the job while unpaid. Once paid it belongs to the till and is left alone.
 */
async function syncExpense(tx: Tx, before: JobRow, after: JobRow, feeAsExpense: boolean, userId: string) {
  const due = after.completedOn !== null && Boolean(after.feeKurus);
  if (after.expenseId) {
    const unpaid = and(eq(e.id, after.expenseId), eq(e.status, "Bekliyor"));
    if (!due) await tx.delete(e).where(unpaid);
    else await tx.update(e).set({ supplierId: after.supplierId, amountKurus: after.feeKurus!, expenseDate: after.completedOn!, updatedAt: new Date() }).where(unpaid);
    return;
  }
  const wasDue = before.completedOn !== null && Boolean(before.feeKurus);
  if (!feeAsExpense || !due || wasDue) return;
  const [patient] = await tx.select({ firstName: p.firstName, lastName: p.lastName }).from(p).where(eq(p.id, after.patientId));
  const [expense] = await tx
    .insert(e)
    .values({
      clinicId: after.clinicId,
      supplierId: after.supplierId,
      category: EXPENSE_CATEGORY,
      expenseDate: after.completedOn!,
      amountKurus: after.feeKurus!,
      method: "Havale/EFT",
      status: "Bekliyor",
      notes: `Laboratuvar işi: ${patient.firstName} ${patient.lastName}, ${after.description}`,
      createdBy: userId,
    })
    .returning({ id: e.id });
  await tx.update(j).set({ expenseId: expense.id }).where(eq(j.id, after.id));
}

/** The job, locked until the transaction ends, with its latest trip. */
async function lockJob(tx: Tx, clinicId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [job] = await tx.select().from(j).where(inClinic(clinicId, id)).for("update");
  if (!job) return null;
  const [last] = await tx.select().from(s).where(eq(s.jobId, id)).orderBy(desc(s.seq)).limit(1);
  return { job, last };
}

export async function updateLabJob(clinicId: string, id: string, input: z.infer<typeof labJobUpdate>, userId: string): Promise<boolean> {
  await assertDentist(clinicId, input.dentistId);
  const { labFeeAsExpense } = await getClinicSetting(clinicId, "billing");
  return db.transaction(async (tx) => {
    const current = await lockJob(tx, clinicId, id);
    if (!current) return false;
    const { lab, fee, dentistId, description, notes, completedOn, ...trip } = input;

    const shipment = { ...current.last, ...trip };
    assertDates(shipment);
    const completed = completedOn === undefined ? current.job.completedOn : completedOn;
    if (completed && !shipment.receivedOn) throw new ConflictError("Laboratuvardan gelmemiş iş tamamlanamaz.");

    await tx
      .update(s)
      .set({ stage: shipment.stage, sentOn: shipment.sentOn, dueOn: shipment.dueOn, receivedOn: shipment.receivedOn })
      .where(eq(s.id, current.last.id));
    const [updated] = await tx
      .update(j)
      .set({
        // Undefined fields are left as they are.
        dentistId,
        description,
        notes,
        completedOn,
        supplierId: lab === undefined ? undefined : (await ensureSupplier(tx, clinicId, lab)).id,
        feeKurus: fee == null ? fee : toKurus(fee),
        updatedAt: new Date(),
      })
      .where(inClinic(clinicId, id))
      .returning();
    await syncExpense(tx, current.job, updated, labFeeAsExpense, userId);
    return true;
  });
}

/** Sends a job that came back (e.g. after a try-in) to the lab again. */
export async function sendLabJobAgain(clinicId: string, id: string, input: z.infer<typeof labShipmentInput>): Promise<boolean> {
  assertDates(input);
  return db.transaction(async (tx) => {
    const current = await lockJob(tx, clinicId, id);
    if (!current) return false;
    if (current.job.completedOn) throw new ConflictError("Tamamlanmış iş yeniden gönderilemez. Önce işi yeniden açınız.");
    if (!current.last.receivedOn) throw new ConflictError("Bu iş zaten laboratuvarda.");
    if (input.sentOn < current.last.receivedOn) throw new ConflictError("Gönderim tarihi, işin son geliş tarihinden önce olamaz.");
    await tx.insert(s).values({ clinicId, jobId: id, seq: current.last.seq + 1, ...input });
    return true;
  });
}

/** Deletes the job and its expense, unless that was already paid. */
export async function deleteLabJob(clinicId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  return db.transaction(async (tx) => {
    const [job] = await tx.delete(j).where(inClinic(clinicId, id)).returning({ expenseId: j.expenseId });
    if (job?.expenseId) await tx.delete(e).where(and(eq(e.id, job.expenseId), eq(e.status, "Bekliyor")));
    return Boolean(job);
  });
}

/** Names of patients with an appointment in the range whose work is still at the lab, by clinic. */
export async function patientsWaitingForLab(range: { from: Date; to: Date }): Promise<Map<string, string[]>> {
  const rows = await db
    .selectDistinct({ clinicId: j.clinicId, patientId: p.id, firstName: p.firstName, lastName: p.lastName })
    .from(j)
    .innerJoin(s, and(eq(s.jobId, j.id), isNull(s.receivedOn)))
    .innerJoin(p, eq(p.id, j.patientId))
    .innerJoin(a, and(eq(a.patientId, j.patientId), eq(a.clinicId, j.clinicId)))
    .where(and(gte(a.startsAt, range.from), lt(a.startsAt, range.to), inArray(a.status, [...UPCOMING])))
    .orderBy(p.firstName, p.lastName);
  return new Map([...Map.groupBy(rows, (r) => r.clinicId)].map(([clinicId, list]) => [clinicId, list.map((r) => `${r.firstName} ${r.lastName}`)]));
}
