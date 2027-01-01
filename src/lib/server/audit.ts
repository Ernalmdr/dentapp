import "server-only";
import { and, desc, eq, gte, inArray, like, lt, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { db, schema } from "@/db";
import { AUDIT_ACTIONS, RECORD_LABELS, SETTINGS_ROUTE_PREFIX, describeRequest, routesOfRecord, type AuditAction } from "@/lib/audit";
import { DEMO_CLINIC_SLUG_PREFIX } from "@/lib/demo";
import { dayRangeInstants } from "@/lib/reports";
import type { ClinicContext } from "./dal";
import { patientNameContains } from "./search";

/** Client IP as Vercel reports it (the first x-forwarded-for entry). */
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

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

export interface AuditLogUser {
  id: string;
  name: string;
}

export const AUDIT_PAGE_SIZE = 100;

/** Query of GET /api/audit-log; every filter is optional and they add up. */
export const auditQuery = z.object({
  /** Pages back: the id of the last entry already shown. */
  before: z.uuid().optional(),
  /** Clinic days, both inclusive. */
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  userId: z.string().max(100).optional(),
  action: z.enum(AUDIT_ACTIONS).optional(),
  /** A name from RECORD_LABELS, e.g. "Reçete". */
  record: z.enum(RECORD_LABELS).optional(),
  patientId: z.uuid().optional(),
  /** Part of the patient's name. */
  patient: z.string().trim().max(100).optional(),
});
type AuditQuery = z.infer<typeof auditQuery>;

function recordFilter(label: string) {
  const { routes, settings } = routesOfRecord(label);
  return or(inArray(schema.auditLog.resource, routes), settings ? like(schema.auditLog.resource, `${SETTINGS_ROUTE_PREFIX}%`) : undefined);
}

/** A page of the clinic's entries that match the filters, newest first. */
export async function listAuditLog(clinicId: string, query: AuditQuery = {}): Promise<AuditLogRow[]> {
  const log = schema.auditLog;
  const cursor = alias(log, "cursor");
  const p = schema.patients;
  const rows = await db
    .select()
    .from(log)
    .where(
      and(
        eq(log.clinicId, clinicId),
        query.from ? gte(log.createdAt, dayRangeInstants({ from: query.from, to: query.from }).from) : undefined,
        query.to ? lt(log.createdAt, dayRangeInstants({ from: query.to, to: query.to }).to) : undefined,
        query.userId ? eq(log.userId, query.userId) : undefined,
        query.action ? eq(log.action, query.action) : undefined,
        query.record ? recordFilter(query.record) : undefined,
        query.patientId ? eq(log.patientId, query.patientId) : undefined,
        query.patient
          ? inArray(log.patientId, db.select({ id: p.id }).from(p).where(and(eq(p.clinicId, clinicId), patientNameContains(query.patient))))
          : undefined,
        // Compared in the database: a JS date drops the microseconds, which would skip entries written in the same millisecond.
        query.before
          ? sql`(${log.createdAt}, ${log.id}) < (${db
              .select({ createdAt: cursor.createdAt, id: cursor.id })
              .from(cursor)
              .where(and(eq(cursor.id, query.before), eq(cursor.clinicId, clinicId)))})`
          : undefined,
      ),
    )
    .orderBy(desc(log.createdAt), desc(log.id))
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

/** Everyone with an entry in the clinic's log, including people who have left the team. */
export async function listAuditUsers(clinicId: string): Promise<AuditLogUser[]> {
  const seen = db.selectDistinct({ userId: schema.auditLog.userId }).from(schema.auditLog).where(eq(schema.auditLog.clinicId, clinicId));
  const users = await db.select({ id: schema.user.id, name: schema.user.name }).from(schema.user).where(inArray(schema.user.id, seen));
  return users.sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

/**
 * How long the access log is kept. Real clinics: 2 years, the minimum the SBYS
 * regulation (m.17) asks of health information systems; to be confirmed by the lawyer.
 * The public demo clinic: 1 day, since anyone can use it.
 */
export const AUDIT_RETENTION_DAYS = 730;
const DEMO_AUDIT_RETENTION_DAYS = 1;

const daysBefore = (now: Date, days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

/**
 * Daily cron: deletes entries past their retention period. audit_log is
 * append-only in the database (migration 0022); this transaction is the only
 * place that lifts the delete guard, and only for itself.
 */
export async function purgeAuditLog(now: Date = new Date()): Promise<number> {
  const log = schema.auditLog;
  const demoClinics = db
    .select({ id: schema.organization.id })
    .from(schema.organization)
    .where(like(schema.organization.slug, `${DEMO_CLINIC_SLUG_PREFIX}%`));
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('dentapp.audit_purge', 'on', true)`);
    const rows = await tx
      .delete(log)
      .where(
        or(
          lt(log.createdAt, daysBefore(now, AUDIT_RETENTION_DAYS)),
          and(inArray(log.clinicId, demoClinics), lt(log.createdAt, daysBefore(now, DEMO_AUDIT_RETENTION_DAYS))),
        ),
      )
      .returning({ id: log.id });
    return rows.length;
  });
}
