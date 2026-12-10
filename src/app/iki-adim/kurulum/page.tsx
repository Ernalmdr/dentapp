import { TwoFactorSetup } from "@/components/auth/TwoFactorSetup";
import { emailEnabled } from "@/lib/server/email";

/** E-mailed codes are offered only where e-mail can be sent (Brevo set up). */
export default function TwoFactorSetupPage() {
  return <TwoFactorSetup emailAvailable={emailEnabled()} />;
}
