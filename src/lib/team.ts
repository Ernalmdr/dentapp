/** Shared types for Ayarlar > Kullanıcılar (clinic members and pending invitations). */

export interface TeamMember {
  memberId: string;
  userId: string;
  name: string;
  title: string;
  email: string;
  role: string; // owner, admin, hekim, asistan, sekreter
  /** Listed in dentist pickers (see isDentistMember). */
  isDentist: boolean;
  lastLogin?: string; // ISO timestamp
}

export interface TeamInvitation {
  id: string;
  email: string;
  role: string;
  expiresAt: string;
}

export interface Team {
  members: TeamMember[];
  invitations: TeamInvitation[];
}

/** What /davet/[id] shows before the invitee signs in. */
export interface InvitationPreview {
  email: string;
  clinicName: string;
  inviterName: string;
  role: string;
  expiresAt: string;
  /** Only "pending" can be accepted. "cancelled" covers invitations the invitee turned down too. */
  status: "pending" | "expired" | "accepted" | "cancelled";
}

export function invitationStatus(status: string, expiresAt: Date, now: Date = new Date()): InvitationPreview["status"] {
  if (status === "accepted") return "accepted";
  if (status !== "pending") return "cancelled";
  return expiresAt > now ? "pending" : "expired";
}

export const invitationPath = (id: string) => `/davet/${id}`;

/** The invitation id when `path` is an invitation link. */
export const invitationIdOf = (path: string) => /^\/davet\/([\w-]+)$/.exec(path)?.[1];

/**
 * Whether a member is listed as a dentist ("Hekim"). An explicit choice in Ayarlar > Kullanıcılar
 * wins; otherwise the Hekim role and the clinic owner (usually a dentist in small clinics) are.
 */
export function isDentistMember(role: string, isDentist: boolean | null | undefined): boolean {
  if (isDentist != null) return isDentist;
  return role.split(",").some((r) => r.trim() === "hekim" || r.trim() === "owner");
}
