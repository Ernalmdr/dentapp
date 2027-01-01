// Pages outside the app shell that signed-out visitors can open. Shared by
// src/proxy.ts (who may open them) and AppShell (they render without the menu).

/** Sign-in and sign-up: signed-in users are sent on to the app. */
export const AUTH_PAGES = ["/login", "/register"];

/** The form a patient fills in on the clinic's tablet; the link's token follows. */
export const HEALTH_FORM_PATH = "/saglik-formu/";

/** The clinic's public page where patients ask for an appointment; the clinic's slug follows. */
export const BOOKING_PATH = "/randevu-al/";

/** Work both signed in and signed out: invitation, patient form and booking links, password reset, the 2FA code step, e-mail verification and the legal pages. */
export const OPEN_PAGE_PREFIXES = ["/davet/", HEALTH_FORM_PATH, BOOKING_PATH, "/sifremi-unuttum", "/sifre-sifirla", "/iki-adim", "/e-posta-dogrula", "/gizlilik", "/kullanim-kosullari"];

export const isOpenPage = (pathname: string) => OPEN_PAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix));

/** Pages that render on their own, without the sidebar and top bar. */
export const isStandalonePage = (pathname: string) => AUTH_PAGES.includes(pathname) || isOpenPage(pathname);

/** A `next` redirect target: same-site paths only, never a full URL. */
export const safeNext = (next: string | null | undefined) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
