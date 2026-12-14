"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import StatusPage from "@/components/ui/StatusPage";
import { primaryButton, softButton } from "@/components/ui/button-styles";

/** Shown inside the app shell when a page throws; the menu keeps working. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <StatusPage
      icon={AlertTriangle}
      tone="danger"
      title="Bir Şeyler Ters Gitti"
      description={
        <>
          Sayfa yüklenirken beklenmeyen bir hata oluştu. Tekrar denemeniz çoğu zaman yeterlidir.
          {digest && <span className="mt-2 block text-xs text-text-placeholder">Hata kodu: {digest}</span>}
        </>
      }
    >
      <button type="button" onClick={retry} className={primaryButton}>
        <RotateCcw className="h-4 w-4" />
        Tekrar Dene
      </button>
      <Link href="/" className={softButton}>
        Ana Sayfaya Dön
      </Link>
    </StatusPage>
  );
}
