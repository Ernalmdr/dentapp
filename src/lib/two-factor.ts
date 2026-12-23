// Two-factor authentication rules shared by the server (enforcement) and the client (redirects).
import { DEMO_EMAIL } from "./demo";

/** Error code the API answers with (403) while the signed-in user has not set up 2FA. */
export const TWO_FACTOR_REQUIRED = "TWO_FACTOR_REQUIRED";

/** Code entry after the password, for accounts with 2FA. */
export const TWO_FACTOR_VERIFY_PATH = "/iki-adim";
/** First-time setup, forced for accounts without 2FA. */
export const TWO_FACTOR_SETUP_PATH = "/iki-adim/kurulum";

/** `method` is null until 2FA is set up. Older accounts with e-mailed codes may have no backup codes. */
export interface TwoFactorStatus {
  method: "app" | "email" | null;
  hasBackupCodes: boolean;
  /** False when no e-mail provider is configured, so e-mailed codes cannot be chosen. */
  emailAvailable: boolean;
}

/** Every account must use 2FA, except the shared public demo account (it has no single owner). */
export const needsTwoFactorSetup = (user: { email: string; twoFactorEnabled?: boolean | null }) =>
  !user.twoFactorEnabled && user.email !== DEMO_EMAIL;
