/** Shared types for Ayarlar > Kullanıcılar (clinic members and pending invitations). */

export interface TeamMember {
  memberId: string;
  userId: string;
  name: string;
  title: string;
  email: string;
  role: string; // owner, admin, hekim, asistan, sekreter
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
  role: string;
  /** pending and not expired */
  valid: boolean;
}

export const invitationPath = (id: string) => `/davet/${id}`;
