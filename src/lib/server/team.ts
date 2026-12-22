import "server-only";
import { and, asc, eq, gt, max } from "drizzle-orm";
import { db, schema } from "@/db";
import { invitationStatus, isDentistMember, type InvitationPreview, type Team } from "@/lib/team";

const m = schema.member;
const u = schema.user;
const inv = schema.invitation;

/** Members (with their last sign-in) and pending invitations of the clinic. */
export async function listTeam(clinicId: string): Promise<Team> {
  const lastLogin = db
    .select({ userId: schema.session.userId, at: max(schema.session.createdAt).as("at") })
    .from(schema.session)
    .groupBy(schema.session.userId)
    .as("last_login");

  const [members, invitations] = await Promise.all([
    db
      .select({ memberId: m.id, userId: u.id, name: u.name, title: u.title, email: u.email, role: m.role, isDentist: m.isDentist, lastLogin: lastLogin.at })
      .from(m)
      .innerJoin(u, eq(u.id, m.userId))
      .leftJoin(lastLogin, eq(lastLogin.userId, u.id))
      .where(eq(m.organizationId, clinicId))
      .orderBy(asc(m.createdAt)),
    db
      .select({ id: inv.id, email: inv.email, role: inv.role, expiresAt: inv.expiresAt })
      .from(inv)
      .where(and(eq(inv.organizationId, clinicId), eq(inv.status, "pending"), gt(inv.expiresAt, new Date())))
      .orderBy(asc(inv.createdAt)),
  ]);

  return {
    members: members.map((r) => ({
      ...r,
      isDentist: isDentistMember(r.role, r.isDentist),
      lastLogin: r.lastLogin?.toISOString(),
    })),
    invitations: invitations.map((r) => ({ ...r, role: r.role ?? "hekim", expiresAt: r.expiresAt.toISOString() })),
  };
}

/**
 * Public preview for the invitation link. The id is a long random token that only
 * the inviter shares, so it reveals no more than the link itself.
 */
export async function getInvitationPreview(id: string): Promise<InvitationPreview | null> {
  const [row] = await db
    .select({ email: inv.email, role: inv.role, status: inv.status, expiresAt: inv.expiresAt, clinicName: schema.organization.name, inviterName: u.name })
    .from(inv)
    .innerJoin(schema.organization, eq(schema.organization.id, inv.organizationId))
    .innerJoin(u, eq(u.id, inv.inviterId))
    .where(eq(inv.id, id));
  if (!row) return null;
  return {
    email: row.email,
    clinicName: row.clinicName,
    inviterName: row.inviterName,
    role: row.role ?? "hekim",
    expiresAt: row.expiresAt.toISOString(),
    status: invitationStatus(row.status, row.expiresAt),
  };
}

/** Sets whether a member of the clinic is listed as a dentist. False when no such member. */
export async function setMemberDentist(clinicId: string, memberId: string, isDentist: boolean): Promise<boolean> {
  const rows = await db
    .update(m)
    .set({ isDentist })
    .where(and(eq(m.organizationId, clinicId), eq(m.id, memberId)))
    .returning({ id: m.id });
  return rows.length > 0;
}

/** The clinic member with this user id, or with exactly this name (older appointments store names). */
export async function findClinicMember(clinicId: string, by: { userId?: string | null; name?: string }) {
  const where = by.userId ? eq(u.id, by.userId) : by.name ? eq(u.name, by.name) : undefined;
  if (!where) return undefined;
  const [row] = await db
    .select({ userId: u.id, name: u.name })
    .from(m)
    .innerJoin(u, eq(u.id, m.userId))
    .where(and(eq(m.organizationId, clinicId), where))
    .limit(1);
  return row;
}
