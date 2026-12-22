import type { Metadata } from "next";
import { LegalPage } from "@/components/auth/LegalPage";
import { PRIVACY_POLICY } from "@/lib/legal-texts";

export const metadata: Metadata = { title: `${PRIVACY_POLICY.title} | DentaSphere` };

export default function PrivacyPolicyPage() {
  return <LegalPage text={PRIVACY_POLICY} />;
}
