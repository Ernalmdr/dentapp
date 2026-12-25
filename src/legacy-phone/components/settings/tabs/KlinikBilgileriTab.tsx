"use client";

import React, { useRef } from "react";
import { Building2, Trash2, Upload, Clock } from "lucide-react";
import { isClinicEmail } from "@/lib/settings-schema";
import type { ClinicInfoSettings } from "@/lib/settings-types";
import {
  SettingsCard,
  SettingsField,
  SettingsToggle,
  settingsInputClass,
} from "@/legacy-phone/components/settings/SettingsUI";
import { useModal } from "@/components/modals/ModalContext";
import { cn } from "@/lib/utils";

/** The logo is saved as text with the settings, which takes a third more than the file. */
const MAX_LOGO_BYTES = 350 * 1024;

interface KlinikBilgileriTabProps {
  value: ClinicInfoSettings;
  onChange: (val: ClinicInfoSettings) => void;
}

export default function KlinikBilgileriTab({
  value,
  onChange,
}: KlinikBilgileriTabProps) {
  const { showToast } = useModal();
  const emailValid = isClinicEmail(value.email);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateField = <K extends keyof ClinicInfoSettings>(
    key: K,
    fieldValue: ClinicInfoSettings[K]
  ) => {
    onChange({ ...value, [key]: fieldValue });
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_LOGO_BYTES) {
      showToast("Logo en fazla 350 KB olabilir. Daha küçük bir dosya seçin.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({ ...value, logoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const updateWorkingDay = (
    index: number,
    patch: Partial<ClinicInfoSettings["workingHours"][number]>
  ) => {
    const nextHours = value.workingHours.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    onChange({ ...value, workingHours: nextHours });
  };

  const timeInputClass =
    "h-9 rounded-xl border border-neutral-border bg-neutral-white px-2.5 text-xs text-text-primary outline-none focus:border-green-800 dark:focus:border-green-400 focus:ring-1 focus:ring-green-800/20 transition-colors";

  return (
    <div className="space-y-6">
      <SettingsCard
        icon={Building2}
        title="Klinik Bilgileri"
        description="Faturalarda, reçetelerde ve hasta bilgilendirmelerinde görünecek bilgiler."
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-neutral-grid">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl border border-neutral-border bg-neutral-white flex items-center justify-center overflow-hidden shrink-0">
              {value.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={value.logoUrl}
                  alt="Klinik logosu"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Building2 className="h-7 w-7 text-text-secondary" />
              )}
            </div>
            <div>
              <p className="text-[13px] font-medium text-text-primary">
                Klinik Logosu
              </p>
              <p className="text-xs text-text-secondary mt-0.5">
                PNG veya JPG, en az 256×256 px
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              onChange={handleLogoChange}
              className="hidden"
              aria-label="Klinik logosu yükle"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-neutral-border bg-neutral-white text-xs font-medium text-text-primary hover:bg-neutral-bg transition-colors cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Değiştir
            </button>
            <button
              type="button"
              disabled={!value.logoUrl}
              onClick={() => updateField("logoUrl", null)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-neutral-border bg-transparent text-xs font-medium text-text-secondary hover:text-status-danger-text hover:border-status-danger-text/30 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Kaldır
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SettingsField inline label="Klinik Adı">
            <input
              type="text"
              value={value.clinicName}
              onChange={(e) => updateField("clinicName", e.target.value)}
              className={settingsInputClass}
              placeholder="Örn. Açıkkalın Diş Kliniği"
            />
          </SettingsField>

          <SettingsField inline label="Telefon">
            <input
              type="tel"
              value={value.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              className={settingsInputClass}
              placeholder="+90 232 000 00 00"
            />
          </SettingsField>

          <SettingsField inline label="Yetkili Kişi">
            <input
              type="text"
              value={value.authorizedPerson}
              onChange={(e) => updateField("authorizedPerson", e.target.value)}
              className={settingsInputClass}
              placeholder="Ad Soyad"
            />
          </SettingsField>

          <SettingsField inline label="E-posta">
            <input
              type="email"
              value={value.email}
              onChange={(e) => updateField("email", e.target.value)}
              aria-invalid={!emailValid || undefined}
              className={cn(settingsInputClass, !emailValid && "border-status-danger-text!")}
              placeholder="klinik@ornek.com"
            />
            {!emailValid && (
              <p className="text-xs text-status-danger-text xl:col-start-2">Geçerli bir e-posta adresi girin.</p>
            )}
          </SettingsField>

          <SettingsField inline label="Vergi Dairesi">
            <input
              type="text"
              value={value.taxOffice}
              onChange={(e) => updateField("taxOffice", e.target.value)}
              className={settingsInputClass}
              placeholder="Vergi Dairesi"
            />
          </SettingsField>

          <SettingsField inline label="Web Sitesi">
            <input
              type="text"
              value={value.website}
              onChange={(e) => updateField("website", e.target.value)}
              className={settingsInputClass}
              placeholder="www.ornek.com"
            />
          </SettingsField>

          <SettingsField inline label="Vergi No">
            <input
              type="text"
              value={value.taxNumber}
              onChange={(e) => updateField("taxNumber", e.target.value)}
              className={settingsInputClass}
              placeholder="10 haneli vergi numarası"
            />
          </SettingsField>

          <SettingsField inline label="Şehir / İlçe">
            <input
              type="text"
              value={value.cityDistrict}
              onChange={(e) => updateField("cityDistrict", e.target.value)}
              className={settingsInputClass}
              placeholder="İZMİR / KARŞIYAKA"
            />
          </SettingsField>

          <SettingsField inline label="Adres" className="sm:col-span-2">
            <textarea
              rows={2}
              value={value.address}
              onChange={(e) => updateField("address", e.target.value)}
              className={cn(settingsInputClass, "h-auto py-2.5 resize-none")}
              placeholder="Açık klinik adresi"
            />
          </SettingsField>
        </div>
      </SettingsCard>

      <SettingsCard
        icon={Clock}
        title="Çalışma Saatleri"
        description="Randevu takviminde açık görünecek gün ve saatler."
      >
        <div className="divide-y divide-neutral-grid">
          {value.workingHours.map((item, idx) => (
            <div
              key={item.day}
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-3 min-w-[140px]">
                <SettingsToggle
                  checked={item.enabled}
                  onChange={(enabled) => updateWorkingDay(idx, { enabled })}
                  ariaLabel={`${item.day} çalışma durumu`}
                />
                <span
                  className={cn(
                    "text-[13px] font-medium",
                    item.enabled
                      ? "text-text-primary"
                      : "text-text-secondary"
                  )}
                >
                  {item.day}
                </span>
              </div>

              {item.enabled ? (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={item.start}
                    onChange={(e) =>
                      updateWorkingDay(idx, { start: e.target.value })
                    }
                    aria-label={`${item.day} başlangıç saati`}
                    className={timeInputClass}
                  />
                  <span className="text-xs text-text-secondary">
                    —
                  </span>
                  <input
                    type="time"
                    value={item.end}
                    onChange={(e) =>
                      updateWorkingDay(idx, { end: e.target.value })
                    }
                    aria-label={`${item.day} bitiş saati`}
                    className={timeInputClass}
                  />
                </div>
              ) : (
                <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-neutral-grid text-text-secondary">
                  Kapalı
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t border-neutral-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium text-text-primary">
              Öğle arası
            </p>
            <p className="text-xs text-text-secondary">
              Randevu takviminde mola olarak işaretlenir.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={value.lunchStart}
              onChange={(e) => updateField("lunchStart", e.target.value)}
              aria-label="Öğle arası başlangıç saati"
              className={timeInputClass}
            />
            <span className="text-xs text-text-secondary">
              —
            </span>
            <input
              type="time"
              value={value.lunchEnd}
              onChange={(e) => updateField("lunchEnd", e.target.value)}
              aria-label="Öğle arası bitiş saati"
              className={timeInputClass}
            />
          </div>
        </div>
      </SettingsCard>
    </div>
  );
}
