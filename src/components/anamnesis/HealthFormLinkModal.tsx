"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, X } from "lucide-react";
import { renderSVG } from "uqr";
import { useModal } from "@/components/modals/ModalContext";
import { Skeleton } from "@/components/ui/Skeleton";
import { primaryButtonSmall, softButtonSmall } from "@/components/ui/button-styles";
import { api } from "@/lib/api-client";
import { FORM_LINK_MINUTES } from "@/lib/health-form";
import { cn } from "@/lib/utils";

/** Creates the patient's form link and shows it as a QR code for the patient's phone or the clinic's tablet. */
export default function HealthFormLinkModal({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { showToast } = useModal();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    api<{ path: string }>(`/api/patients/${patientId}/anamnesis/form`, { method: "POST" })
      .then(({ path }) => current && setUrl(window.location.origin + path))
      .catch((e: Error) => current && setError(e.message));
    return () => {
      current = false;
    };
  }, [patientId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copy = () =>
    navigator.clipboard.writeText(url!).then(
      () => showToast("Bağlantı kopyalandı.", "success"),
      () => showToast("Bağlantı kopyalanamadı.", "error"),
    );

  // Rendered in <body>: the page content sits below the top bar and the menu, which the overlay must cover.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div role="dialog" aria-modal="true" aria-labelledby="health-form-title" className="relative w-full max-w-md rounded-2xl border border-neutral-border bg-neutral-surface p-6 shadow-2xl">
        <button type="button" onClick={onClose} aria-label="Kapat" className="absolute right-4 top-4 cursor-pointer rounded-lg p-2 text-text-secondary hover:bg-neutral-soft">
          <X className="h-4 w-4" />
        </button>
        <h2 id="health-form-title" className="pr-8 font-serif text-lg text-text-primary">
          Sağlık Formu Karekodu
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-text-secondary">
          Hasta karekodu kendi telefonunun kamerasıyla okutup formu doldurur. Kliniğin tabletiyle de okutabilirsiniz; tablette DentaSphere oturumu açık olmasın.
        </p>
        {error ? (
          <p role="alert" className="mt-4 rounded-xl bg-status-danger-bg p-3 text-xs text-status-danger-text">
            {error}
          </p>
        ) : url ? (
          <img
            src={`data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(url, { border: 2 }))}`}
            alt="Hasta formunun karekodu"
            className="mx-auto mt-5 size-56 rounded-xl bg-white p-1"
          />
        ) : (
          <Skeleton className="mx-auto mt-5 size-56" />
        )}
        <p className="mt-4 text-center text-xs text-text-secondary">
          Bağlantı {FORM_LINK_MINUTES / 60} saat geçerlidir ve tek kullanımlıktır. Yeni bağlantı oluşturulunca eskisi kapanır.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={copy} disabled={!url} className={cn(softButtonSmall, "disabled:opacity-60")}>
            <Copy className="h-3.5 w-3.5" />
            Bağlantıyı Kopyala
          </button>
          <button type="button" onClick={onClose} className={primaryButtonSmall}>
            Tamam
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
