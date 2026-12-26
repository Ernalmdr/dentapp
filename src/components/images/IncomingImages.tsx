"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { ImageUploadModal } from "@/components/modals/ImageUploadModal";
import LoadState from "@/components/ui/LoadState";
import { outlineButtonSmall } from "@/components/ui/button-styles";
import { toTrDate } from "@/lib/account-client";
import { api, json } from "@/lib/api-client";
import type { PatientImage } from "@/lib/images";
import type { ImageDraft } from "@/lib/images-client";
import { timeAgo } from "@/lib/notifications";
import { usePolling } from "@/lib/use-polling";
import { useResource } from "@/lib/use-resource";
import type { IncomingImage } from "@/lib/xray-agents";

const POLL_MS = 30_000;

/** "Eşleşmeyi Bekleyenler": films from the clinic's X-ray computer whose patient nobody has confirmed. Hidden when there are none. */
export default function IncomingImages({ onMatched }: { onMatched: () => void }) {
  const { showToast, confirm } = useModal();
  const { data, status, reload, run } = useResource<[IncomingImage[]]>(["/api/incoming-images"]);
  const [matching, setMatching] = useState<IncomingImage | null>(null);
  usePolling(reload, POLL_MS);

  // Nothing waits in most clinics, so the first read shows no placeholder.
  if (status.loading) return null;
  const films = data?.[0] ?? [];
  if (!status.error && films.length === 0) return null;

  const handleMatch = async (_file: File | null, draft: ImageDraft) => {
    if (!matching) return;
    const saved = await run(api<PatientImage>(`/api/incoming-images/${matching.id}/match`, json("POST", draft)));
    onMatched();
    showToast(`${saved.type} görüntüsü "${saved.patientName}" hastasına kaydedildi.`, "success");
  };

  const handleDelete = async (film: IncomingImage) => {
    const ok = await confirm({
      title: "Film Silinsin mi?",
      record: { name: film.fileName, detail: toTrDate(film.takenAt) },
      description: "Film DentaSphere'den silinir. Klinikteki röntgen programında kalır, yeniden gönderilmez.",
      irreversible: true,
      confirmLabel: "Filmi Sil",
    });
    if (!ok) return;
    try {
      await run(api<void>(`/api/incoming-images/${film.id}`, json("DELETE")));
      showToast("Film silindi.", "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Silme başarısız.", "error");
    }
  };

  return (
    <section>
      <h2 className="font-serif text-2xl leading-tight text-text-primary">
        Eşleşmeyi Bekleyenler {films.length > 0 && <span className="tabular-nums text-text-secondary">({films.length})</span>}
      </h2>
      <p className="mt-1 text-sm text-text-secondary">Röntgen bilgisayarından gelen filmler. Hastası onaylanan film arşive girer.</p>

      <LoadState {...status} title="Bekleyen Filmler Yüklenemedi" size="row" className="mt-4">
        <ul className="mt-4 divide-y divide-neutral-border border-y border-neutral-border">
          {films.map((film) => (
            <li key={film.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3">
              {/* Private file served by our own route, so no image optimizer. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={film.src} alt="" loading="lazy" className="h-14 w-20 shrink-0 rounded-lg bg-black object-cover" />
              <div className="min-w-0 flex-1 basis-40">
                <p className="text-sm font-semibold text-text-primary">
                  {film.suggestion ? `Önerilen hasta: ${film.suggestion.patientName}` : "Hasta bulunamadı"}
                </p>
                <p className="truncate text-xs text-text-secondary" title={film.fileName}>
                  {film.fileName}
                </p>
                <p className="text-xs text-text-secondary tabular-nums">{timeAgo(film.receivedAt)} geldi</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setMatching(film)} className={outlineButtonSmall}>
                  {film.suggestion ? "Hastayı Onayla" : "Hasta Seç"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(film)}
                  title="Filmi Sil"
                  aria-label="Filmi Sil"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-status-danger-border bg-status-danger-bg text-status-danger-text transition-opacity hover:opacity-80 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </LoadState>

      <ImageUploadModal isOpen={matching !== null} incoming={matching} onClose={() => setMatching(null)} onSave={handleMatch} />
    </section>
  );
}
