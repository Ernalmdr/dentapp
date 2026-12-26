"use client";

import React from "react";
import { Info, Check } from "lucide-react";
import { AiSupportSettings } from "@/lib/settings-types";
import {
  SettingsSection,
  SettingsToggleRow,
} from "@/components/settings/SettingsUI";
import LoadState from "@/components/ui/LoadState";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { useAiStatus } from "@/lib/ai-client";
import { cn, formatCount } from "@/lib/utils";

interface AiDestekTabProps {
  value: AiSupportSettings;
  onChange: (val: AiSupportSettings) => void;
}

const IMAGE_TYPE_OPTIONS: {
  key: keyof AiSupportSettings["imageTypes"];
  label: string;
}[] = [
  { key: "panoramic", label: "Panoramik" },
  { key: "bitewing", label: "Bitewing" },
  { key: "periapical", label: "Periapikal" },
];

export default function AiDestekTab({ value, onChange }: AiDestekTabProps) {
  const { ai, status } = useAiStatus();
  const models = [ai?.model, ai?.xrayModel].filter(Boolean);

  const toggleImageType = (key: keyof AiSupportSettings["imageTypes"]) => {
    onChange({
      ...value,
      imageTypes: {
        ...value.imageTypes,
        [key]: !value.imageTypes[key],
      },
    });
  };

  return (
    <div className="space-y-10">
      <SettingsSection title="Bağlantı" description="Bu ayki kullanım ve sınır.">
        {!ai || !status.ready ? (
          <LoadState {...status} title="Bağlantı Durumu Yüklenemedi" size="row" skeleton={<SkeletonLines />} />
        ) : models.length ? (
          <p className="text-sm leading-relaxed text-text-body">
            <span className="font-semibold text-text-primary">{models.join(" ve ")}</span> bağlı. Bu ay{" "}
            <span className="tabular-nums">{formatCount(ai.used)} / {formatCount(ai.limit)}</span> istek kullanıldı.
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-text-body">
            Yapay zekâ modeli bağlı değil. Not özetleme, soru anlama, bilgilendirme metni ve röntgen analizi bağlantı kurulunca görünür.
          </p>
        )}
      </SettingsSection>

      <SettingsSection
        title="AI Destek"
        description="Yapay zeka özelliklerini kliniğinize göre açıp kapatın."
      >
        <div>
          <SettingsToggleRow
            title="Röntgen ve film analizi"
            description="Oral sayfasında açılan filmde çürük, kök ucu lezyonu, gömülü diş ve eski işlemleri işaretler."
            checked={value.xrayAnalysis}
            onChange={(checked) => onChange({ ...value, xrayAnalysis: checked })}
          />
          <SettingsToggleRow
            title="Not özetleme"
            description="Hastanın notlarını tarihleriyle birkaç cümleye indirir."
            checked={value.noteSummarization}
            onChange={(checked) =>
              onChange({ ...value, noteSummarization: checked })
            }
          />
          <SettingsToggleRow
            title="Soru anlama"
            description="AI Destek kutusunda hazır kalıplara uymayan soruların ne sorduğunu bulur. Yanıt yine kayıtlardan hesaplanır."
            checked={value.questionUnderstanding}
            onChange={(checked) => onChange({ ...value, questionUnderstanding: checked })}
          />
          <SettingsToggleRow
            title="Randevu önerileri"
            description="Tedavi planına göre ideal kontrol ve işlem randevu aralıkları önerir."
            checked={value.appointmentSuggestions}
            onChange={(checked) =>
              onChange({ ...value, appointmentSuggestions: checked })
            }
          />
          <SettingsToggleRow
            title="Hasta bilgilendirme metni"
            description="Hasta Eğitimi sayfasında yeni rehber için taslak yazar."
            checked={value.patientInfoText}
            onChange={(checked) =>
              onChange({ ...value, patientInfoText: checked })
            }
            noBorder
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title="Analiz Edilecek Görüntüler"
        description="Yapay zeka analizine açık görüntü türleri."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {IMAGE_TYPE_OPTIONS.map((item) => {
            const checked = value.imageTypes[item.key];
            return (
              <label
                key={item.key}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3.5 py-3 cursor-pointer transition-colors",
                  checked
                    ? "border-green-800/40 dark:border-green-400/50 bg-neutral-bg"
                    : "border-neutral-border bg-neutral-white hover:border-neutral-border-strong"
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleImageType(item.key)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors",
                    checked
                      ? "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400"
                      : "border-neutral-border-strong bg-neutral-white"
                  )}
                >
                  {checked && <Check className="h-3 w-3 stroke-[2.5]" />}
                </span>
                <span className="text-[13px] font-medium text-text-primary">
                  {item.label}
                </span>
              </label>
            );
          })}
        </div>
      </SettingsSection>

      <SettingsSection
        title="Veri ve Gizlilik"
        description="Her zaman geçerlidir, kapatılamaz."
      >
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-text-body">
          <li>Hastanın adı, T.C. kimlik numarası, telefonu ve e-postası metinden çıkarılmadan hiçbir not gönderilmez.</li>
          <li>Film, dosyasındaki hasta bilgileri silinerek gönderilir. Filmin üzerine yazılmış ad silinemez.</li>
          <li>Hiçbir sonuç hekim onaylamadan hasta kartına yazılmaz.</li>
        </ul>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-neutral-border bg-neutral-track px-3.5 py-3">
          <Info className="h-4 w-4 shrink-0 text-green-800 dark:text-status-success-text mt-0.5" />
          <p className="text-xs leading-relaxed text-text-body">
            AI sonuçları yardımcı bilgidir; teşhis ve tedavi kararı her zaman hekime aittir.
          </p>
        </div>
      </SettingsSection>
    </div>
  );
}
