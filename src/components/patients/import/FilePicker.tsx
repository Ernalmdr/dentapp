"use client";

import { useState } from "react";
import { Download, FileUp } from "lucide-react";
import { outlineButtonSmall } from "@/components/ui/button-styles";
import { csvBlob } from "@/lib/csv";
import { saveBlob } from "@/lib/download";
import { IMPORT_FIELDS, type ImportField } from "@/lib/patient-import";
import { TABLE_FILE_TYPES } from "@/lib/table-file";
import { cn } from "@/lib/utils";

const TEMPLATE: ImportField[] = ["firstName", "lastName", "tcNo", "birthDate", "gender", "phone", "email", "address", "district", "city"];

const downloadTemplate = () => saveBlob(csvBlob(TEMPLATE.map((field) => IMPORT_FIELDS[field].label), []), "hasta-listesi-sablonu.csv");

interface Props {
  reading: boolean;
  onFile: (file: File) => void;
}

/** First step: the list exported from the old program, chosen or dropped. */
export default function FilePicker({ reading, onFile }: Props) {
  const [dragging, setDragging] = useState(false);

  return (
    <section className="space-y-4">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file && !reading) onFile(file);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-start gap-4 rounded-3xl border border-dashed p-6 transition-colors focus-within:border-green-800 focus-within:ring-1 focus-within:ring-green-800 sm:flex-row sm:items-center sm:gap-6 sm:p-9 dark:focus-within:border-green-400 dark:focus-within:ring-green-400",
          dragging ? "border-green-800 bg-neutral-soft dark:border-green-400" : "border-neutral-border-strong bg-neutral-surface hover:bg-neutral-soft",
        )}
      >
        <input
          type="file"
          accept={TABLE_FILE_TYPES}
          disabled={reading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            // Cleared so that the same file can be chosen again after it was corrected.
            e.target.value = "";
            if (file) onFile(file);
          }}
          className="sr-only"
        />
        <span className="rounded-2xl bg-green-50 p-4 text-green-500 dark:bg-status-success-bg dark:text-status-success-text">
          <FileUp className="h-5 w-5" />
        </span>
        <span>
          <span className="block font-serif text-[22px] leading-tight text-text-primary">{reading ? "Dosya Okunuyor..." : "Hasta Listesini Seçiniz"}</span>
          <span className="mt-1.5 block max-w-xl text-sm leading-relaxed text-text-body">
            Önceki programınızdan aldığınız Excel (.xlsx) ya da CSV dosyasını seçiniz veya buraya sürükleyiniz. Excel dosyasında ilk sayfa okunur.
          </span>
        </span>
      </label>
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <p className="max-w-2xl text-xs leading-relaxed text-text-secondary">
          Bu adımda hiçbir şey kaydedilmez. Sütunları eşleştirip satırları kontrol ettikten sonra aktarmayı siz başlatırsınız.
        </p>
        <button type="button" onClick={downloadTemplate} className={outlineButtonSmall}>
          <Download className="h-3.5 w-3.5" />
          Boş Şablonu İndir
        </button>
      </div>
    </section>
  );
}
