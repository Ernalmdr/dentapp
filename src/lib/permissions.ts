import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc, ownerAc } from "better-auth/plugins/organization/access";
import type { AccessSettings } from "./settings-types";

/**
 * Clinic roles and what each may do. Shared by the server (route guards) and
 * the client (hiding actions), so both read the same rules.
 *
 * Areas mirror the permission matrix in Ayarlar > Kullanıcılar ve Roller.
 */
const statement = {
  ...defaultStatements,
  patient: ["access"], // Hasta kartı
  clinical: ["access"], // Oral ve tedavi kaydı
  appointment: ["access"], // Randevular
  billing: ["access"], // Fatura ve hesap
  prescription: ["access"], // Reçete yazma
  stock: ["access"], // Stok
  report: ["access"], // Raporlar
  settings: ["access"], // Ayarlar
} as const;

export const ac = createAccessControl(statement);
export type ClinicArea = Exclude<keyof typeof statement, keyof typeof defaultStatements>;

/** Grants "access" to each listed area. */
function grant<const A extends ClinicArea>(...areas: A[]) {
  return Object.fromEntries(areas.map((a) => [a, ["access"]])) as { [K in A]: ["access"] };
}
const all = grant("patient", "clinical", "appointment", "billing", "prescription", "stock", "report", "settings");

export const roles = {
  // Clinic owner: everything, including deleting the clinic.
  owner: ac.newRole({ ...ownerAc.statements, ...all }),
  // Yönetici: everything except deleting the clinic.
  admin: ac.newRole({ ...adminAc.statements, ...all }),
  // Raporlar only if the clinic opens it (see canAccess).
  hekim: ac.newRole(grant("patient", "clinical", "appointment", "billing", "prescription")),
  asistan: ac.newRole(grant("patient", "clinical", "appointment", "stock")),
  sekreter: ac.newRole(grant("patient", "appointment", "billing")),
};

export type ClinicRole = keyof typeof roles;

export const CLINIC_AREAS: ClinicArea[] = ["patient", "clinical", "appointment", "billing", "prescription", "stock", "report", "settings"];

export const AREA_LABELS: Record<ClinicArea, string> = {
  patient: "Hasta Kartı",
  clinical: "Oral ve Tedavi Kaydı",
  appointment: "Randevular",
  billing: "Fatura, Hesap ve Gider",
  prescription: "Reçete Yazma",
  stock: "Stok",
  report: "Raporlar",
  settings: "Ayarlar",
};

export const ROLE_LABELS: Record<ClinicRole, string> = {
  owner: "Klinik Sahibi",
  admin: "Yönetici",
  hekim: "Hekim",
  asistan: "Asistan",
  sekreter: "Sekreter",
};

/** True for the role labels (AuthUser.role) that may change clinic-wide content and settings. */
export const isManagerLabel = (label: string): boolean => label === ROLE_LABELS.owner || label === ROLE_LABELS.admin;

export function isClinicRole(value: string): value is ClinicRole {
  return value in roles;
}

/** Turkish name of a role as stored; unknown ones are shown as they are. */
export const roleLabel = (role: string): string => (isClinicRole(role) ? ROLE_LABELS[role] : role);

/** The member's known roles; Better Auth stores them comma-separated. */
const rolesOf = (role: string): ClinicRole[] =>
  role
    .split(",")
    .map((r) => r.trim())
    .filter(isClinicRole);

/**
 * True if any of the member's roles grants the area, or the clinic opened it to the role
 * (`access`, set in Ayarlar > Kullanıcılar ve Yetkiler).
 */
export function canAccess(role: string, area: ClinicArea, access?: AccessSettings): boolean {
  return rolesOf(role).some(
    (r) => roles[r].authorize({ [area]: ["access"] }).success || (r === "hekim" && area === "report" && access?.dentistReports === true),
  );
}

/**
 * True if the clinic lets the member add photos of signed consent forms and nothing else of the
 * clinical record. Members with clinical access need no such permission.
 */
export const onlyAddsConsentPhotos = (role: string, access: AccessSettings): boolean =>
  access.secretaryConsentPhotos && rolesOf(role).includes("sekreter") && !canAccess(role, "clinical");
