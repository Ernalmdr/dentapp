import type { Metadata } from "next";
import { LegalPage } from "@/components/auth/LegalPage";
import { TERMS_OF_USE } from "@/lib/legal-texts";

export const metadata: Metadata = { title: `${TERMS_OF_USE.title} | DentaSphere` };

export default function TermsOfUsePage() {
  return <LegalPage text={TERMS_OF_USE} />;
}
