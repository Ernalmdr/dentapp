"use client";

import { Copy, ExternalLink } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { SettingsSection, SettingsToggleRow, settingsInputClass } from "@/components/settings/SettingsUI";
import LoadState from "@/components/ui/LoadState";
import { outlineButton } from "@/components/ui/button-styles";
import type { BookingRequests } from "@/lib/booking";
import { useResource } from "@/lib/use-resource";

/** Ayarlar > Randevu Ayarları > Online Randevu: the switch and the link to share with patients. */
export default function OnlineBookingSection({ enabled, onChange }: { enabled: boolean; onChange: (enabled: boolean) => void }) {
  const { showToast } = useModal();
  const { data, status } = useResource<[BookingRequests]>(enabled ? ["/api/appointment-requests"] : null);
  const link = data ? window.location.origin + data[0].path : "";

  const copy = () =>
    navigator.clipboard.writeText(link).then(
      () => showToast("Randevu bağlantısı kopyalandı.", "success"),
      () => showToast("Bağlantı kopyalanamadı. Elle seçip kopyalayın.", "error"),
    );

  return (
    <SettingsSection title="Online Randevu" description="Hastalar boş saatlerinizi görüp randevu talep etsin. Siz onaylayınca randevu kesinleşir.">
      <SettingsToggleRow
        title="Online randevu talebi alma"
        description="Talepler Randevular sayfasının üstünde bekler. Hekimlerinizin adı, randevu türleri ve boş saatler bağlantıyı açan herkese görünür. Telefon numarası doğrulanmaz; tanımadığınız hastayı onaylamadan önce arayın."
        checked={enabled}
        onChange={onChange}
      />
      {enabled && (
        <div className="pt-4">
          <LoadState {...status} title="Bağlantı Yüklenemedi" size="row">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input readOnly value={link} aria-label="Randevu bağlantısı" onFocus={(e) => e.target.select()} className={settingsInputClass} />
              <button type="button" onClick={copy} className={outlineButton}>
                <Copy className="h-4 w-4" />
                Kopyala
              </button>
              <a href={link} target="_blank" rel="noreferrer" className={outlineButton}>
                <ExternalLink className="h-4 w-4" />
                Aç
              </a>
            </div>
            <p className="mt-2 text-[13px] text-text-secondary">Bağlantı, değişiklikleri kaydettikten sonra çalışır. Web sitenize, Google işletme profilinize ya da WhatsApp mesajınıza ekleyebilirsiniz.</p>
          </LoadState>
        </div>
      )}
    </SettingsSection>
  );
}
