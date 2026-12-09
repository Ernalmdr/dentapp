import "server-only";
import { and, desc, eq, inArray, like, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { describeRequest, type AuditAction } from "@/lib/audit";
import { DEMO_CLINIC_SLUG_PREFIX } from "@/lib/demo";
import type { ClinicContext } from "./dal";

/** Client IP as Vercel reports it (the first x-forwarded-for entry). */
const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

/**
 * Writes the access log row for a successful API request, if the request is
 * one we log (see describeRequest). Never throws: a logging failure is
 * reported but does not undo the user's action.
 */
export async function recordAccess(req: Request, clinic: ClinicContext): Promise<void> {
  const entry = describeRequest(req.method, req.url);
  if (!entry) return;
  try {
    await db.insert(schema.auditLog).values({
      clinicId: clinic.clinicId,
      userId: clinic.user.id,
      userName: clinic.user.name,
      ...entry,
      ipAddress: clientIp(req),
    });
  } catch (err) {
    console.error("[audit] could not record access:", err);
  }
}

// IP addresses are stored for investigations but never sent to the browser: in the
// public demo clinic, visitors would otherwise see each other's addresses.
export interface AuditLogRow {
  id: string;
  createdAt: string;
  userName: string;
  action: AuditAction;
  resource: string;
  recordId: string | null;
  patientId: string | null;
  patientName: string | null;
}

export const AUDIT_PAGE_SIZE = 100;

/** Newest entries first; `before` (an ISO time) pages back, `patientId` narrows to one patient. */
export async function listAuditLog(clinicId: string, opts: { before?: Date; patientId?: string } = {}): Promise<AuditLogRow[]> {
  const log = schema.auditLog;
  const rows = await db
    .select()
    .from(log)
    .where(
      and(
        eq(log.clinicId, clinicId),
        opts.patientId ? eq(log.patientId, opts.patientId) : undefined,
        opts.before ? lt(log.createdAt, opts.before) : undefined,
      ),
    )
    .orderBy(desc(log.createdAt))
    .limit(AUDIT_PAGE_SIZE);

  const patientIds = [...new Set(rows.map((r) => r.patientId).filter((id): id is string => Boolean(id)))];
  const patients = patientIds.length
    ? await db
        .select({ id: schema.patients.id, name: sql<string>`${schema.patients.firstName} || ' ' || ${schema.patients.lastName}` })
        .from(schema.patients)
        .where(and(eq(schema.patients.clinicId, clinicId), inArray(schema.patients.id, patientIds)))
    : [];
  const names = new Map(patients.map((p) => [p.id, p.name]));

  return rows.map((r) => ({
    id: r.id,
    createdAt: r.createdAt.toISOString(),
    userName: r.userName,
    action: r.action as AuditAction,
    resource: r.resource,
    recordId: r.recordId,
    patientId: r.patientId,
    patientName: r.patientId ? (names.get(r.patientId) ?? null) : null,
  }));
}

/** Days the public demo clinic keeps its access log; real clinics keep theirs (retention not decided yet). */
const DEMO_AUDIT_RETENTION_DAYS = 1;

/** Daily cron: anyone can use the demo clinic, so its log is trimmed instead of growing forever. */
export async function purgeDemoAuditLog(now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - DEMO_AUDIT_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const demoClinics = db
    .select({ id: schema.organization.id })
    .from(schema.organization)
    .where(like(schema.organization.slug, `${DEMO_CLINIC_SLUG_PREFIX}%`));
  const rows = await db
    .delete(schema.auditLog)
    .where(and(inArray(schema.auditLog.clinicId, demoClinics), lt(schema.auditLog.createdAt, cutoff)))
    .returning({ id: schema.auditLog.id });
  return rows.length;
}
