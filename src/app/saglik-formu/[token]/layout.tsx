import type { Metadata } from "next";

// The link opens a patient's form, so it must not end up in search engines or in other sites' logs.
export const metadata: Metadata = { title: "Sağlık Bilgi Formu", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function HealthFormLayout({ children }: { children: React.ReactNode }) {
  return children;
}
