"use client";

import React from "react";
import type { NotificationSettings, ReminderSettings } from "@/lib/settings-types";
import {
  SettingsCard,
  SettingsToggleRow,
  settingsInputClass,
} from "@/components/settings/SettingsUI";
import { PREFERENCE_LABELS, UNSUPPORTED_PREFERENCE_IDS } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const REMINDERS: { id: keyof ReminderSettings; title: string; description: string }[] = [
  { id: "today", title: "Bugünkü randevular", description: "Bugünün randevu sayısı." },
  { id: "approval", title: "Onay bekleyen tedaviler", description: "Hastanın onayını bekleyen planlı tedaviler." },
  { id: "stock", title: "Kritik stok", description: "Eşiğin altına inen ürünler. Stok yetkisi olanlar görür." },
  { id: "expense", title: "Ödeme bekleyen giderler", description: "Ödenmemiş giderlerin sayısı ve toplamı. Fatura yetkisi olanlar görür." },
  { id: "receivable", title: "Bekleyen alacak", description: "Hastaların toplam borcu. Fatura yetkisi olanlar görür." },
];

interface BildirimlerTabProps {
  value: NotificationSettings;
  onChange: (val: NotificationSettings) => void;
}

export default function BildirimlerTab({
  value,
  onChange,
}: BildirimlerTabProps) {
  const updateChannel = (
    key: keyof NotificationSettings["channels"],
    checked: boolean
  ) => {
    onChange({
      ...value,
      channels: {
        ...value.channels,
        [key]: checked,
      },
    });
  };

  const updatePreference = (
    id: string,
    channel: "inApp" | "email" | "sms",
    checked: boolean
  ) => {
    onChange({
      ...value,
      preferences: value.preferences.map((row) =>
        row.id === id ? { ...row, [channel]: checked } : row
      ),
    });
  };

  return (
    <div className="space-y-6">
      <SettingsCard
        title="Bildirim Kanalları"
        description="Bildirimleri hangi yollarla almak istediğinizi seçin."
      >
        <div className="divide-y divide-neutral-grid">
          <SettingsToggleRow
            title="Uygulama içi bildirimler"
            description="Sağ üstteki zil simgesinde görünür."
            checked={value.channels.inApp}
            onChange={(checked) => updateChannel("inApp", checked)}
            noBorder
          />
          <SettingsToggleRow
            title="E-posta bildirimleri"
            description="Bildirimi alacak ekip üyelerinin hesap e-postasına gönderilir."
            checked={value.channels.email}
            onChange={(checked) => updateChannel("email", checked)}
            noBorder
          />
          <SettingsToggleRow
            title="SMS bildirimleri"
            description="Yakında: SMS sağlayıcısı henüz bağlı değil."
            checked={false}
            onChange={() => {}}
            disabled
            noBorder
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="Bildirim Tercihleri"
        description="Hangi olayda hangi kanaldan bildirim gideceğini seçin. Bildirimler olayın yetki alanına sahip ekip üyelerine gider; işlemi yapan kişiye gitmez."
      >
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-border text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                <th className="py-2.5 pr-4">Olay</th>
                <th className="py-2.5 px-3 text-center w-24">Uygulama</th>
                <th className="py-2.5 px-3 text-center w-24">E-posta</th>
                <th className="py-2.5 pl-3 text-center w-20">SMS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-grid">
              {value.preferences.map((row) => {
                const label = PREFERENCE_LABELS[row.id] ?? row.event;
                const unsupported = UNSUPPORTED_PREFERENCE_IDS.has(row.id);
                const cell = (channel: "inApp" | "email" | "sms", name: string, disabled = unsupported) => (
                  <input
                    type="checkbox"
                    checked={!disabled && row[channel]}
                    disabled={disabled}
                    onChange={(e) => updatePreference(row.id, channel, e.target.checked)}
                    aria-label={`${label} - ${name}`}
                    className="h-4 w-4 rounded border-neutral-border-strong dark:border-neutral-border accent-green-800 dark:accent-green-400 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 focus:ring-2 focus:ring-green-800/30"
                  />
                );
                return (
                  <tr key={row.id} className="hover:bg-neutral-track/60 transition-colors">
                    <td className="py-3 pr-4">
                      <p className={cn("text-[13px] font-medium", unsupported ? "text-text-placeholder" : "text-text-primary")}>{label}</p>
                      {unsupported && <p className="text-[11px] text-text-placeholder">Yakında</p>}
                    </td>
                    <td className="py-3 px-3 text-center">{cell("inApp", "Uygulama")}</td>
                    <td className="py-3 px-3 text-center">{cell("email", "E-posta")}</td>
                    <td className="py-3 pl-3 text-center">{cell("sms", "SMS", true)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SettingsCard>

      <SettingsCard
        title="Ana Sayfa Hatırlatmaları"
        description="Ana sayfadaki Hatırlatmalar satırında hangi maddelerin görüneceğini seçin."
      >
        <div className="divide-y divide-neutral-grid">
          {REMINDERS.map(({ id, title, description }) => (
            <SettingsToggleRow
              key={id}
              title={title}
              description={description}
              checked={value.reminders[id]}
              onChange={(checked) => onChange({ ...value, reminders: { ...value.reminders, [id]: checked } })}
              noBorder
            />
          ))}
        </div>
      </SettingsCard>

      <SettingsCard
        title="Sessiz Saatler"
        description="Bu saatler arasında e-posta bildirimi gönderilmez; uygulama içi bildirimler gelmeye devam eder."
      >
        <SettingsToggleRow
          title="Sessiz saatleri kullan"
          checked={value.quietHoursEnabled}
          onChange={(checked) =>
            onChange({ ...value, quietHoursEnabled: checked })
          }
        />

        <div
          className={cn(
            "flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 transition-opacity",
            !value.quietHoursEnabled && "opacity-50 pointer-events-none"
          )}
        >
          <span className="text-[13px] font-medium text-text-primary">
            Saat aralığı
          </span>
          <div className="flex items-center gap-2.5">
            <input
              type="time"
              aria-label="Sessiz saat başlangıcı"
              value={value.quietStart}
              disabled={!value.quietHoursEnabled}
              onChange={(e) =>
                onChange({ ...value, quietStart: e.target.value })
              }
              className={cn(settingsInputClass, "w-32")}
            />
            <span className="text-xs text-text-secondary">-</span>
            <input
              type="time"
              aria-label="Sessiz saat bitişi"
              value={value.quietEnd}
              disabled={!value.quietHoursEnabled}
              onChange={(e) => onChange({ ...value, quietEnd: e.target.value })}
              className={cn(settingsInputClass, "w-32")}
            />
          </div>
        </div>
      </SettingsCard>
    </div>
  );
}
