/** Public demo account, created by src/db/seed.ts and offered on the login page. */
export const DEMO_EMAIL = "demo@dentasphere.test";
export const DEMO_PASSWORD = "demo1234";
export const DEMO_CLINIC_NAME = "DentaSphere Ağız ve Diş Sağlığı Polikliniği";
export const DEMO_DOCTOR_NAME = "Dr. Selin Yılmaz";
/** Slug prefix of the demo clinic. Nothing is e-mailed from it, since anyone can sign in to it. */
export const DEMO_CLINIC_SLUG_PREFIX = "demo-";
export const isDemoClinicSlug = (slug: string | null | undefined) => Boolean(slug?.startsWith(DEMO_CLINIC_SLUG_PREFIX));
