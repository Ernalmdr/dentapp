"use client";

import React, { useState } from "react";
import { Pencil, Plus, Trash2, Check, X } from "lucide-react";
import type {
  AppointmentSettings,
  AppointmentTypeItem,
} from "@/lib/settings-types";
import {
  SettingsSection,
  SettingsField,
  SettingsToggleRow,
  settingsInputClass,
  settingsSelectClass,
} from "@/components/settings/SettingsUI";
import OnlineBookingSection from "@/components/settings/OnlineBookingSection";
import SmsAccountSection from "@/components/settings/SmsAccountSection";
import { fillTemplate } from "@/lib/email-templates";
import { smsCount, type SmsAccountState } from "@/lib/sms";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

interface RandevuAyarlariTabProps {
  value: AppointmentSettings;
  onChange: (val: AppointmentSettings) => void;
}

const TEMPLATE_VARIABLES = [
  "{hasta_adi}",
  "{tarih}",
  "{saat}",
  "{hekim}",
] as const;

/** Values of ordinary length, to estimate how many SMS a reminder takes. */
const TEMPLATE_SAMPLE = { hasta_adi: "Ayşe Yılmaz", tarih: "15.01.2027", saat: "14:30", hekim: "Dt. Mehmet Demir" };

const PRESET_COLORS = [
  "#3F8F55",
  "#4A78B5",
  "#8B5CF6",
  "#D97706",
  "#B3261E",
  "#0D9488",
  "#EC4899",
  "#64748B",
];

export default function RandevuAyarlariTab({
  value,
  onChange,
}: RandevuAyarlariTabProps) {
  const [formMode, setFormMode] = useState<"closed" | "add" | "edit">("closed");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftDuration, setDraftDuration] = useState("30");
  const [draftColor, setDraftColor] = useState("#3F8F55");

  const sms = useResource<[SmsAccountState]>(["/api/sms-account"]);
  const smsState = sms.data?.[0] ?? null;
  const smsConnected = Boolean(smsState?.account);
  const smsParts = smsCount(fillTemplate(value.reminderTemplate, TEMPLATE_SAMPLE));

  const openAddForm = () => {
    setFormMode("add");
    setEditingId(null);
    setDraftName("");
    setDraftDuration("30");
    setDraftColor("#3F8F55");
  };

  const openEditForm = (item: AppointmentTypeItem) => {
    setFormMode("edit");
    setEditingId(item.id);
    setDraftName(item.name);
    setDraftDuration(String(item.duration));
    setDraftColor(item.color);
  };

  const closeForm = () => {
    setFormMode("closed");
    setEditingId(null);
  };

  const handleSaveType = () => {
    const trimmedName = draftName.trim();
    const parsedDuration = Math.max(5, parseInt(draftDuration, 10) || 30);
    if (!trimmedName) return;

    if (formMode === "add") {
      const newItem: AppointmentTypeItem = {
        id: `at-${Date.now()}`,
        name: trimmedName,
        duration: parsedDuration,
        color: draftColor,
      };
      onChange({
        ...value,
        appointmentTypes: [...value.appointmentTypes, newItem],
      });
    } else if (formMode === "edit" && editingId) {
      onChange({
        ...value,
        appointmentTypes: value.appointmentTypes.map((t) =>
          t.id === editingId
            ? {
                ...t,
                name: trimmedName,
                duration: parsedDuration,
                color: draftColor,
              }
            : t
        ),
      });
    }
    closeForm();
  };

  const handleDeleteType = (id: string) => {
    onChange({
      ...value,
      appointmentTypes: value.appointmentTypes.filter((t) => t.id !== id),
    });
    if (editingId === id) {
      closeForm();
    }
  };

  const appendTemplateVariable = (variable: string) => {
    const current = value.reminderTemplate;
    const needsSpace =
      current.length > 0 && !current.endsWith(" ") && !current.endsWith("\n");
    onChange({
      ...value,
      reminderTemplate: `${current}${needsSpace ? " " : ""}${variable}`,
    });
  };

  return (
    <div className="space-y-10">
      <SettingsSection
        title="Genel Ayarlar"
        description="Randevu süresi ve takvim görünümü."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SettingsField label="Varsayılan Süre">
            <select
              value={value.defaultDuration}
              onChange={(e) =>
                onChange({ ...value, defaultDuration: e.target.value })
              }
              className={settingsSelectClass}
            >
              <option value="15 dakika">15 dakika</option>
              <option value="30 dakika">30 dakika</option>
              <option value="45 dakika">45 dakika</option>
              <option value="60 dakika">60 dakika</option>
            </select>
          </SettingsField>

          <SettingsField label="Günün Başlangıcı">
            <input
              type="time"
              value={value.dayStart}
              onChange={(e) =>
                onChange({ ...value, dayStart: e.target.value })
              }
              className={settingsInputClass}
            />
          </SettingsField>

          <SettingsField label="Takvim Aralığı">
            <select
              value={value.calendarInterval}
              onChange={(e) =>
                onChange({ ...value, calendarInterval: e.target.value })
              }
              className={settingsSelectClass}
            >
              <option value="10 dakika">10 dakika</option>
              <option value="15 dakika">15 dakika</option>
              <option value="30 dakika">30 dakika</option>
            </select>
          </SettingsField>

          <SettingsField label="Günün Bitişi">
            <input
              type="time"
              value={value.dayEnd}
              onChange={(e) => onChange({ ...value, dayEnd: e.target.value })}
              className={settingsInputClass}
            />
          </SettingsField>

          <SettingsField label="Takvim Görünümü">
            <select
              value={value.calendarView}
              onChange={(e) =>
                onChange({ ...value, calendarView: e.target.value })
              }
              className={settingsSelectClass}
            >
              <option value="Gün">Gün</option>
              <option value="Hafta">Hafta</option>
              <option value="Ay">Ay</option>
            </select>
          </SettingsField>
        </div>

        <div className="mt-5 pt-2 border-t border-neutral-grid">
          <SettingsToggleRow
            title="Çakışan randevulara izin verme"
            description="Aynı hekime, saatleri çakışan ikinci bir randevu verilemez."
            checked={value.preventOverlapping}
            onChange={(checked) =>
              onChange({ ...value, preventOverlapping: checked })
            }
          />
        </div>
      </SettingsSection>

      <OnlineBookingSection enabled={value.onlineBookingEnabled} onChange={(onlineBookingEnabled) => onChange({ ...value, onlineBookingEnabled })} />

      <SettingsSection
        title="Hatırlatmalar"
        description="Randevudan bir gün önce hastaya e-posta veya SMS gönderin."
      >
        <SettingsToggleRow
          title="E-posta ile randevu hatırlatma"
          description="Her sabah 09:00'da ertesi gün randevusu olan, e-posta adresi kayıtlı ve hasta kartında hatırlatma rızası işaretli hastalara gönderilir."
          checked={value.emailReminderEnabled}
          onChange={(checked) =>
            onChange({ ...value, emailReminderEnabled: checked })
          }
        />
        <SettingsToggleRow
          title="SMS ile randevu hatırlatma"
          description={
            sms.status.ready && !smsConnected
              ? "Önce aşağıdaki SMS Hesabı bölümünden kliniğin Netgsm hesabını bağlayın."
              : "Aynı saatte, cep telefonu kayıtlı ve hatırlatma rızası işaretli hastalara gönderilir. E-posta da açıksa hasta ikisini de alır."
          }
          checked={value.smsReminderEnabled}
          // It can always be turned off, but only turned on with an account.
          disabled={!smsConnected && !value.smsReminderEnabled}
          onChange={(checked) => onChange({ ...value, smsReminderEnabled: checked })}
        />

        <div
          className={cn(
            "space-y-4 pt-4 transition-opacity",
            !value.emailReminderEnabled && !value.smsReminderEnabled && "opacity-55"
          )}
        >
          <SettingsField label="Mesaj Şablonu">
            <textarea
              rows={3}
              value={value.reminderTemplate}
              onChange={(e) =>
                onChange({ ...value, reminderTemplate: e.target.value })
              }
              placeholder="Hatırlatma mesajınızı yazın..."
              className="w-full rounded-xl border border-neutral-border bg-neutral-white p-3 text-xs text-text-primary placeholder:text-text-placeholder outline-none focus:border-green-800 dark:focus:border-green-400 focus:ring-1 focus:ring-green-800/20 transition-colors resize-y"
            />
          </SettingsField>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-text-secondary">
              Değişken ekle:
            </span>
            {TEMPLATE_VARIABLES.map((variable) => (
              <button
                key={variable}
                type="button"
                onClick={() => appendTemplateVariable(variable)}
                className="rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1 text-[11px] tabular-nums text-green-800 dark:text-text-body hover:bg-neutral-bg transition-colors cursor-pointer"
              >
                {variable}
              </button>
            ))}
          </div>
          {value.smsReminderEnabled && (
            <p className="text-[13px] text-text-secondary">
              Bu mesaj hasta başına yaklaşık {smsParts} SMS tutar. Kampanya veya tanıtım eklemeyin; reklam içeren mesaj için hastanın İYS&apos;de kayıtlı izni gerekir.
            </p>
          )}
        </div>
      </SettingsSection>

      <SettingsSection title="Sağlık Formu" description="Anamnezi boş olan hastaya form bağlantısı gönderin.">
        <SettingsToggleRow
          title="Sağlık formunu otomatik gönderme"
          description={
            sms.status.ready && !smsConnected
              ? "Önce aşağıdaki SMS Hesabı bölümünden kliniğin Netgsm hesabını bağlayın."
              : "Her sabah 09:00'da, ertesi gün randevusu olan ve anamnezi hiç doldurulmamış hastalara SMS gider. Hasta formu ikinci bir SMS'le gelen kodla açar. Kapalıyken formu hasta kartından tek tek gönderebilirsiniz."
          }
          checked={value.healthFormSmsEnabled}
          disabled={!smsConnected && !value.healthFormSmsEnabled}
          onChange={(checked) => onChange({ ...value, healthFormSmsEnabled: checked })}
        />
      </SettingsSection>

      <SmsAccountSection state={smsState} status={sms.status} onChange={(next) => sms.setData(() => [next])} />

      <SettingsSection
        title="Randevu Türleri"
        description="Takvimde görünen renkler ve varsayılan süreler."
        action={
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-800 dark:bg-green-400 px-3.5 py-2 text-xs font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Yeni Tür
          </button>
        }
      >
        {formMode !== "closed" && (
          <div className="mb-5 rounded-xl border border-neutral-border bg-neutral-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-text-primary">
                {formMode === "add"
                  ? "Yeni Randevu Türü Ekle"
                  : "Randevu Türünü Düzenle"}
              </p>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Formu kapat"
                className="text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <SettingsField label="Tür Adı" className="sm:col-span-2">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Örn: Ortodonti Kontrolü"
                  className={settingsInputClass}
                />
              </SettingsField>

              <SettingsField label="Süre (dk)">
                <input
                  type="number"
                  min={5}
                  step={5}
                  value={draftDuration}
                  onChange={(e) => setDraftDuration(e.target.value)}
                  className={settingsInputClass}
                />
              </SettingsField>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-text-body mr-1">
                  Renk:
                </span>
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setDraftColor(color)}
                    aria-label={`Renk seç: ${color}`}
                    className={cn(
                      "h-6 w-6 rounded-full transition-transform cursor-pointer flex items-center justify-center",
                      draftColor === color
                        ? "ring-2 ring-offset-2 ring-green-800 dark:ring-green-50 dark:ring-offset-neutral-white scale-110"
                        : "hover:scale-105"
                    )}
                    style={{ backgroundColor: color }}
                  >
                    {draftColor === color && (
                      <Check className="h-3 w-3 text-white" />
                    )}
                  </button>
                ))}
                <input
                  type="color"
                  aria-label="Özel renk seç"
                  value={draftColor}
                  onChange={(e) => setDraftColor(e.target.value)}
                  className="h-6 w-8 rounded border border-neutral-border bg-transparent cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-neutral-border px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-neutral-soft cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="button"
                  onClick={handleSaveType}
                  disabled={!draftName.trim()}
                  className="rounded-xl bg-green-800 dark:bg-green-400 px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {formMode === "add" ? "Ekle" : "Güncelle"}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-border text-xs font-semibold text-text-secondary">
                <th className="py-2.5 pr-4">Tür</th>
                <th className="py-2.5 px-4 w-28">Süre</th>
                <th className="py-2.5 pl-4 text-right w-24">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-grid">
              {value.appointmentTypes.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="py-6 text-center text-xs text-text-secondary"
                  >
                    Henüz randevu türü eklenmemiş.
                  </td>
                </tr>
              ) : (
                value.appointmentTypes.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-neutral-track/60 transition-colors"
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-[13px] font-medium text-text-primary">
                          {item.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-text-secondary">
                      {item.duration} dk
                    </td>
                    <td className="py-3 pl-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          aria-label={`${item.name} düzenle`}
                          className="rounded-lg p-1.5 text-text-secondary hover:text-text-primary hover:bg-neutral-grid transition-colors cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteType(item.id)}
                          aria-label={`${item.name} sil`}
                          className="rounded-lg p-1.5 text-text-secondary hover:text-status-danger-text hover:bg-status-danger-bg transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SettingsSection>
    </div>
  );
}
