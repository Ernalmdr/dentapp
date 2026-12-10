// Two-factor authentication rules shared by the server (enforcement) and the client (redirects).
import { DEMO_EMAIL } from "./demo";

/** Error code the API answers with (403) while the signed-in user has not set up 2FA. */
export const TWO_FACTOR_REQUIRED = "TWO_FACTOR_REQUIRED";

/** Code entry after the password, for accounts with 2FA. */
export const TWO_FACTOR_VERIFY_PATH = "/iki-adim";
/** First-time setup, forced for accounts without 2FA. */
export const TWO_FACTOR_SETUP_PATH = "/iki-adim/kurulum";

/** Every account must use 2FA, except the shared public demo account (it has no single owner). */
export const needsTwoFactorSetup = (user: { email: string; twoFactorEnabled?: boolean | null }) =>
  !user.twoFactorEnabled && user.email !== DEMO_EMAIL;
