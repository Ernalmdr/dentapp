import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import StatusPage from "@/components/ui/StatusPage";
import { primaryButton, outlineButton } from "@/components/ui/button-styles";

export const metadata: Metadata = { title: "Sayfa Bulunamadı — DentaSphere" };

export default function NotFound() {
  return (
    <StatusPage
      icon={SearchX}
      code="404"
      title="Sayfa Bulunamadı"
      description="Aradığınız sayfa taşınmış, silinmiş ya da adres hatalı yazılmış olabilir."
    >
      <Link href="/" className={primaryButton}>
        Ana Sayfaya Dön
      </Link>
      <Link href="/hastalar" className={outlineButton}>
        Hastalar
      </Link>
    </StatusPage>
  );
}
