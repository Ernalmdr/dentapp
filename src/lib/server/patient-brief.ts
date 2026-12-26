import "server-only";
import { and, asc, eq, gte, inArray, notInArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { NOT_HELD_STATUSES } from "@/lib/appointment-status";
import { patientBrief, type BriefLine } from "@/lib/patient-brief";
import { canAccess } from "@/lib/permissions";
import { controlDue, type OpenTreatment } from "@/lib/recall";
import { getAccountSummary } from "./account";
import { criticalInfoByPatient } from "./anamnesis";
import { getActivePlan } from "./payment-plans";
import { OPEN_STATUSES, lastVisits } from "./recall";
import { todayInClinic } from "./scope";

const { patients: p, appointments: a, patientTreatments: t } = schema;

/** The patient's records in a few sentences, limited to what `role` may see. */
export async function getPatientBrief(clinicId: string, patientId: string, role: string): Promise<BriefLine[]> {
  const clinical = canAccess(role, "clinical");
  const billing = canAccess(role, "billing");

  const [[card], [next], visits, critical, open, account, plan] = await Promise.all([
    db.select({ controlPeriod: p.controlPeriod }).from(p).where(and(eq(p.clinicId, clinicId), eq(p.id, patientId))),
    db
      .select({ at: a.startsAt, dentist: a.dentist, treatment: a.treatment })
      .from(a)
      .where(and(eq(a.clinicId, clinicId), eq(a.patientId, patientId), gte(a.startsAt, new Date()), notInArray(a.status, NOT_HELD_STATUSES)))
      .orderBy(asc(a.startsAt))
      .limit(1),
    lastVisits(clinicId, [patientId]),
    clinical ? criticalInfoByPatient(clinicId, patientId) : null,
    clinical
      ? db
          .select({ name: t.name, toothNo: t.toothNo, status: t.status })
          .from(t)
          .where(and(eq(t.clinicId, clinicId), eq(t.patientId, patientId), inArray(t.status, OPEN_STATUSES)))
          .orderBy(asc(t.createdAt))
      : null,
    billing ? getAccountSummary(clinicId, patientId) : null,
    billing ? getActivePlan(clinicId, patientId) : null,
  ]);

  const lastVisit = visits.get(patientId) ?? null;
  return patientBrief(
    {
      critical: critical?.get(patientId),
      treatments: open?.map((row) => ({ ...row, status: row.status as OpenTreatment["status"] })),
      nextAppointment: next ?? null,
      lastVisit,
      controlDue: controlDue(card.controlPeriod, lastVisit),
      account: account ? { balance: account.balance, overdue: plan?.overdue ?? 0 } : undefined,
    },
    todayInClinic(),
  );
}
