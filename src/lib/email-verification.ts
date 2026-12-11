import { safeNext } from "./public-routes";

/** Landing page of the e-mailed verification link, and the "check your inbox" screen. */
export const VERIFY_EMAIL_PATH = "/e-posta-dogrula";

/** Where the verification link sends the user: our page, which then goes on to `next`. */
export const verifiedRedirect = (next: string) => `${VERIFY_EMAIL_PATH}?next=${encodeURIComponent(safeNext(next))}`;

/** The "we sent you a link" screen for an address that still has to be verified. */
export const checkInboxPath = (email: string, next = "/") => `${verifiedRedirect(next)}&email=${encodeURIComponent(email)}`;
