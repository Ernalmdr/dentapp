"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import StatusPage from "@/components/ui/StatusPage";
import { primaryButton, outlineButton } from "@/components/ui/button-styles";

/** Last resort when the root layout itself fails: replaces the whole document. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="tr" suppressHydrationWarning>
      <body className="min-h-screen bg-neutral-bg p-6 font-sans sm:p-12 text-text-primary antialiased">
        <title>Hata — DentaSphere</title>
        <ThemeProvider>
          <StatusPage
            icon={AlertTriangle}
            tone="danger"
            title="Bir Şeyler Ters Gitti"
            description="Uygulama açılırken beklenmeyen bir hata oluştu. Sayfayı yeniden yüklemeyi deneyiniz."
          >
            <button type="button" onClick={retry} className={primaryButton}>
              <RotateCcw className="h-4 w-4" />
              Tekrar Dene
            </button>
            <Link href="/" className={outlineButton}>
              Ana Sayfaya Dön
            </Link>
          </StatusPage>
        </ThemeProvider>
      </body>
    </html>
  );
}
