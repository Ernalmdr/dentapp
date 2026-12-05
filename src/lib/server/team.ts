import "server-only";
import { and, asc, eq, gt, max } from "drizzle-orm";
import { db, schema } from "@/db";
import type { InvitationPreview, Team } from "@/lib/team";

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
      .select({ memberId: m.id, userId: u.id, name: u.name, title: u.title, email: u.email, role: m.role, lastLogin: lastLogin.at })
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
    members: members.map((r) => ({ ...r, lastLogin: r.lastLogin?.toISOString() })),
    invitations: invitations.map((r) => ({ ...r, role: r.role ?? "hekim", expiresAt: r.expiresAt.toISOString() })),
  };
}

/**
 * Public preview for the invitation link. The id is a long random token that only
 * the inviter shares, so it reveals no more than the link itself.
 */
export async function getInvitationPreview(id: string): Promise<InvitationPreview | null> {
  const [row] = await db
    .select({ email: inv.email, role: inv.role, status: inv.status, expiresAt: inv.expiresAt, clinicName: schema.organization.name })
    .from(inv)
    .innerJoin(schema.organization, eq(schema.organization.id, inv.organizationId))
    .where(eq(inv.id, id));
  if (!row) return null;
  return {
    email: row.email,
    clinicName: row.clinicName,
    role: row.role ?? "hekim",
    valid: row.status === "pending" && row.expiresAt > new Date(),
  };
}
