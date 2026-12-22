"use client";

import React, { useRef, useState } from "react";
import { Check, DatabaseBackup, Download, UploadCloud, FileSpreadsheet, X, Upload } from "lucide-react";
import { BackupSettings } from "@/lib/settings-types";
import {
  SettingsCard,
  SettingsToggleRow,
  SettingsField,
  settingsInputClass,
  settingsSelectClass,
} from "@/components/settings/SettingsUI";
import { cn } from "@/lib/utils";
import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import { downloadFromApi } from "@/lib/download";

interface YedeklemeVeriTabProps {
  value: BackupSettings;
  onChange: (val: BackupSettings) => void;
  onNotify?: (msg: string, type?: "success" | "info" | "error") => void;
}

const EXPORT_MODULES: {
  key: keyof BackupSettings["exportModules"];
  label: string;
}[] = [
  { key: "patients", label: "Hastalar" },
  { key: "appointments", label: "Randevular" },
  { key: "treatments", label: "Tedaviler ve fiyatlar" },
  { key: "billing", label: "Fatura ve ödemeler" },
  { key: "stock", label: "Stok" },
  { key: "documents", label: "Belgeler" },
];

export default function YedeklemeVeriTab({
  value,
  onChange,
  onNotify,
}: YedeklemeVeriTabProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleBackupNow = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    onChange({
      ...value,
      lastBackupAt: `Bugün, ${hh}:${mm}`,
    });
    onNotify?.("Manuel yedekleme başarıyla tamamlandı.", "success");
  };

  const toggleExportModule = (key: keyof BackupSettings["exportModules"]) => {
    onChange({
      ...value,
      exportModules: {
        ...value.exportModules,
        [key]: !value.exportModules[key],
      },
    });
  };

  /** Downloads the selected modules as one JSON file (the clinic, team and settings are always included). */
  const handleExport = async () => {
    const modules = EXPORT_MODULES.filter(
      (mod) => value.exportModules[mod.key],
    ).map((mod) => mod.key);
    if (modules.length === 0) {
      onNotify?.("Dışa aktarmak için en az bir veri modülü seçin.", "error");
      return;
    }
    setExporting(true);
    const failure = await downloadFromApi(
      `/api/export?modules=${modules.join(",")}`,
      "klinik-verileri.json",
    );
    setExporting(false);
    if (failure) {
      onNotify?.(
        failure.status === 403
          ? "Verileri dışa aktarma yetkisi yalnızca klinik yöneticilerinde."
          : failure.error,
        "error",
      );
    } else {
      onNotify?.(
        `${modules.length} modül JSON dosyası olarak indirildi.`,
        "success",
      );
    }
  };

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    setSelectedFileName(file.name);
    onNotify?.(`"${file.name}" içe aktarma için seçildi.`, "info");
  };

  return (
    <div className="space-y-5">
      {/* Simulated: backups are the database provider's job (see docs/ertelenen-kararlar.md). */}
      {SHOW_SIMULATIONS && (
        <SettingsCard icon={DatabaseBackup} title="Otomatik Yedekleme">
          <div className="mb-4">
            <SettingsToggleRow
              title="Otomatik yedekleme"
              description="Klinik verileri belirlenen aralıklarla şifreli olarak yedeklenir."
              checked={value.autoBackupEnabled}
              onChange={(checked) =>
                onChange({ ...value, autoBackupEnabled: checked })
              }
              noBorder
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-neutral-grid">
            <SettingsField label="Sıklık">
              <select
                value={value.frequency}
                onChange={(e) =>
                  onChange({ ...value, frequency: e.target.value })
                }
                disabled={!value.autoBackupEnabled}
                className={settingsSelectClass}
              >
                <option value="Her gün">Her gün</option>
                <option value="Haftalık">Haftalık</option>
                <option value="Aylık">Aylık</option>
              </select>
            </SettingsField>

            <SettingsField label="Saat">
              <input
                type="time"
                value={value.time}
                onChange={(e) => onChange({ ...value, time: e.target.value })}
                disabled={!value.autoBackupEnabled}
                className={settingsInputClass}
              />
            </SettingsField>

            <SettingsField label="Saklama Süresi">
              <select
                value={value.retention}
                onChange={(e) =>
                  onChange({ ...value, retention: e.target.value })
                }
                disabled={!value.autoBackupEnabled}
                className={settingsSelectClass}
              >
                <option value="7 gün">7 gün</option>
                <option value="30 gün">30 gün</option>
                <option value="90 gün">90 gün</option>
                <option value="1 yıl">1 yıl</option>
              </select>
            </SettingsField>
          </div>

          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-neutral-grid">
            <p className="text-xs text-text-secondary">
              Son yedek:{" "}
              <span className="font-medium text-text-primary">
                {value.lastBackupAt}
              </span>
            </p>
            <button
              type="button"
              onClick={handleBackupNow}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-800 dark:bg-green-400 px-4 py-2 text-xs font-medium text-white hover:bg-text-primary dark:hover:bg-green-400 transition-colors cursor-pointer"
            >
              <DatabaseBackup className="h-3.5 w-3.5" />
              Şimdi Yedekle
            </button>
          </div>
        </SettingsCard>
      )}

      <SettingsCard icon={Download} title="Verileri Dışa Aktar">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
          {EXPORT_MODULES.map((mod) => {
            const checked = value.exportModules[mod.key];
            return (
              <label
                key={mod.key}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer transition-colors",
                  checked
                    ? "border-green-800/40 dark:border-green-400/50 bg-neutral-bg"
                    : "border-neutral-border bg-neutral-white hover:border-neutral-border-strong",
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleExportModule(mod.key)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors",
                    checked
                      ? "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400"
                      : "border-neutral-border-strong bg-neutral-white",
                  )}
                >
                  {checked && <Check className="h-3 w-3 stroke-[2.5]" />}
                </span>
                <span className="text-[13px] font-medium text-text-primary">
                  {mod.label}
                </span>
              </label>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-3 border-t border-neutral-grid">
          <p className="text-xs text-text-secondary">
            Seçilen veriler, klinik bilgileri, ekip ve ayarlarla birlikte tek
            bir <span className="font-medium text-text-primary">JSON</span>{" "}
            dosyası olarak indirilir. Görüntü dosyaları listelenir, dosyaların
            kendisi hasta görüntülerinden indirilir.
          </p>

          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl border disabled:opacity-60 border-green-800 dark:border-green-400 bg-neutral-white px-4 py-2.5 text-xs font-medium text-green-800 dark:text-status-success-text hover:bg-neutral-bg transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? "Hazırlanıyor…" : "Dışa Aktar"}
          </button>
        </div>
      </SettingsCard>

      {/* Simulated until the import from clinics' previous systems is built. */}
      {SHOW_SIMULATIONS && (
        <SettingsCard icon={Upload} title="Verileri İçe Aktar">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFileSelected(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors",
              isDragging
                ? "border-green-800 dark:border-green-400 bg-neutral-track"
                : "border-neutral-border-strong dark:border-green-600 bg-neutral-white/60 dark:bg-neutral-white",
            )}
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-soft text-green-800 dark:text-status-success-text">
              <UploadCloud className="h-5 w-5" />
            </div>
            <p className="text-[13px] font-medium text-text-primary">
              Dosyayı buraya sürükleyin veya seçin
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Excel (.xlsx) veya CSV
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-neutral-border bg-neutral-white px-4 py-2 text-xs font-medium text-text-primary hover:bg-neutral-bg transition-colors cursor-pointer"
            >
              Dosya Seç
            </button>

            {selectedFileName && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-neutral-border bg-neutral-track px-3 py-1.5 text-xs text-green-800 dark:text-green-200">
                <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                <span className="font-medium">{selectedFileName}</span>
                <button
                  type="button"
                  aria-label="Seçili dosyayı temizle"
                  onClick={() => {
                    setSelectedFileName(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="ml-1 rounded p-0.5 hover:bg-sidebar-img-dark/5 dark:hover:bg-green-50/10 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </SettingsCard>
      )}
    </div>
  );
}
