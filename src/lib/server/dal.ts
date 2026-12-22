import "server-only";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { canAccess, type ClinicArea } from "@/lib/permissions";
import { auth } from "./auth";
import { getClinicSetting } from "./settings";
import { needsTwoFactorSetup } from "@/lib/two-factor";
import { ForbiddenError, TwoFactorRequiredError, UnauthorizedError } from "./errors";

export { ConflictError, ForbiddenError, TwoFactorRequiredError, UnauthorizedError } from "./errors";

/**
 * Data Access Layer: every server read/write of clinic data goes through
 * requireMember() so the session, the active clinic and the role are checked
 * next to the data, not only in proxy.ts.
 */
/** Pass the request's headers from a route handler; omit them in server components. */
export async function getCurrentSession(requestHeaders?: Headers) {
  return auth.api.getSession({ headers: requestHeaders ?? (await headers()) });
}

export async function requireUser(requestHeaders?: Headers) {
  const session = await getCurrentSession(requestHeaders);
  if (!session) throw new UnauthorizedError();
  return session.user;
}

export interface ClinicContext {
  user: Awaited<ReturnType<typeof requireUser>>;
  /** Active clinic (Better Auth organization id). Every query must filter by it. */
  clinicId: string;
  role: string;
}

/** Requires a signed-in member of the active clinic, optionally with access to an area. */
export async function requireMember(requestHeaders?: Headers, area?: ClinicArea): Promise<ClinicContext> {
  const session = await getCurrentSession(requestHeaders);
  if (!session) throw new UnauthorizedError();
  if (needsTwoFactorSetup(session.user)) throw new TwoFactorRequiredError();
  const clinicId = session.session.activeOrganizationId;
  if (!clinicId) throw new ForbiddenError("Aktif bir klinik seçilmedi.");

  const [membership] = await db
    .select({ role: schema.member.role })
    .from(schema.member)
    .where(and(eq(schema.member.organizationId, clinicId), eq(schema.member.userId, session.user.id)))
    .limit(1);
  if (!membership) throw new ForbiddenError("Bu kliniğin üyesi değilsiniz.");
  // The clinic's own choice is read only when the role alone does not grant the area.
  if (area && !canAccess(membership.role, area) && !canAccess(membership.role, area, await getClinicSetting(clinicId, "access"))) {
    throw new ForbiddenError();
  }

  return { user: session.user, clinicId, role: membership.role };
}
