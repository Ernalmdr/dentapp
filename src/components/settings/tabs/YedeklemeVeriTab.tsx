"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Download, FileUp } from "lucide-react";
import { SettingsSection } from "@/components/settings/SettingsUI";
import { outlineButton } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";
import { downloadFromApi } from "@/lib/download";

interface YedeklemeVeriTabProps {
  onNotify?: (msg: string, type?: "success" | "info" | "error") => void;
}

const EXPORT_MODULES = [
  { key: "patients", label: "Hastalar" },
  { key: "appointments", label: "Randevular" },
  { key: "treatments", label: "Tedaviler ve fiyatlar" },
  { key: "billing", label: "Fatura ve ödemeler" },
  { key: "stock", label: "Stok" },
  { key: "documents", label: "Belgeler" },
] as const;
type ExportModule = (typeof EXPORT_MODULES)[number]["key"];

export default function YedeklemeVeriTab({
  onNotify,
}: YedeklemeVeriTabProps) {
  const [selected, setSelected] = useState<ExportModule[]>(EXPORT_MODULES.map((m) => m.key));
  const [exporting, setExporting] = useState(false);

  const toggleExportModule = (key: ExportModule) =>
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  /** Downloads the selected modules as one JSON file (the clinic, team and settings are always included). */
  const handleExport = async () => {
    if (selected.length === 0) {
      onNotify?.("Dışa aktarmak için en az bir veri modülü seçin.", "error");
      return;
    }
    setExporting(true);
    const failure = await downloadFromApi(
      `/api/export?modules=${selected.join(",")}`,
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
        `${selected.length} modül JSON dosyası olarak indirildi.`,
        "success",
      );
    }
  };

  return (
    <div className="space-y-10">
      <SettingsSection title="Verileri Dışa Aktar">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
          {EXPORT_MODULES.map((mod) => {
            const checked = selected.includes(mod.key);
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
      </SettingsSection>

      <SettingsSection
        title="Hasta Aktar"
        description="Önceki programınızdan aldığınız Excel ya da CSV hasta listesini yükleyiniz. Kaydetmeden önce her satırı kontrol edebilirsiniz."
        action={
          <Link href="/hastalar/aktar" className={outlineButton}>
            <FileUp className="h-4 w-4" />
            Hasta Aktar
          </Link>
        }
      />
    </div>
  );
}
