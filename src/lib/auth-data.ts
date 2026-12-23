// The signed-in doctor as the UI sees it. Backed by Better Auth's user table.
export interface AuthUser {
  id: string;
  name: string;
  title: string;
  role: string;
  specialty?: string;
  email: string;
  phone?: string;
  diplomaNo?: string;
  registrationNo?: string;
  avatarInitials: string;
  clinicName: string;
  /** Listed in dentist pickers ("Hekim" in Ayarlar > Kullanıcılar). */
  isDentist?: boolean;
}

export function getInitials(name: string): string {
  if (!name) return "DR";
  const parts = name.replace(/^((Dr|Dt|Uzm\.?\s*Dt|Prof|Doç)\.?\s*)/i, "").trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Shape of a user row as returned by Better Auth (session.user) or /api/staff (which adds role and clinic). */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  title?: string | null;
  clinicRole?: string | null;
  specialty?: string | null;
  phone?: string | null;
  diplomaNo?: string | null;
  registrationNo?: string | null;
  clinicName?: string | null;
  isDentist?: boolean;
}

export function toAuthUser(u: UserRecord): AuthUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    title: u.title ?? "Diş Hekimi",
    role: u.clinicRole ?? "Hekim",
    specialty: u.specialty ?? undefined,
    phone: u.phone ?? undefined,
    diplomaNo: u.diplomaNo ?? undefined,
    registrationNo: u.registrationNo ?? undefined,
    clinicName: u.clinicName ?? "DentaSphere Ağız ve Diş Sağlığı Polikliniği",
    avatarInitials: getInitials(u.name),
    isDentist: u.isDentist,
  };
}

// Placeholder shown while the session loads, so layouts don't jump.
export const GUEST_USER: AuthUser = {
  id: "",
  name: "",
  title: "",
  role: "",
  email: "",
  avatarInitials: "",
  clinicName: "DentaSphere Ağız ve Diş Sağlığı Polikliniği",
};
