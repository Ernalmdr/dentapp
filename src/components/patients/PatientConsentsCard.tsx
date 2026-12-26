"use client";

import { useState } from "react";
import { downloadFromApi } from "@/lib/download";
import { Download, FileCheck2, Printer } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { SettingsToggleRow } from "@/components/settings/SettingsUI";
import { useAuth } from "@/lib/auth-context";
import { CONSENT_LABELS, CONSENT_PURPOSES, NOTICE, type ConsentRecordPurpose } from "@/lib/consents";
import { usePatientConsents } from "@/lib/consents-client";
import { consentFormParagraphs, privacyNoticeParagraphs } from "@/lib/kvkk-texts";
import LoadState from "@/components/ui/LoadState";

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Patient card: KVKK privacy notice and optional consents, with the text to print and sign. */
export function PatientConsentsCard({ patientId, patientName }: { patientId: string; patientName: string }) {
  const { user } = useAuth();
  const { showToast, openPrintPreview } = useModal();
  const { consents, status, record } = usePatientConsents(patientId);
  const [saving, setSaving] = useState<ConsentRecordPurpose | null>(null);

  const save = async (purpose: ConsentRecordPurpose, granted: boolean) => {
    setSaving(purpose);
    try {
      await record(purpose, granted);
      showToast(granted ? "Kaydedildi." : "Rıza geri alındı olarak kaydedildi.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Kaydedilemedi.", "error");
    } finally {
      setSaving(null);
    }
  };

  /** KVKK m.11 request: every record of the patient as a JSON file (clinic managers only). */
  const download = async () => {
    const failure = await downloadFromApi(`/api/patients/${patientId}/export`, "hasta-verileri.json");
    if (failure) {
      showToast(failure.status === 403 ? "Hasta verisini dışa aktarma yetkisi yalnızca klinik yöneticilerinde." : failure.error, "error");
    }
  };

  const print = () =>
    openPrintPreview({
      type: "kvkk",
      title: "Aydınlatma Metni ve Açık Rıza Beyanı",
      patientName,
      date: new Date().toLocaleDateString("tr-TR"),
      paragraphs: [...privacyNoticeParagraphs(user.clinicName), ...consentFormParagraphs(consents)],
    });

  return (
    <div className="rounded-xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-neutral-border pb-3">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-green-800 dark:text-status-success-text" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">KVKK ve Rızalar</h3>
        </div>
        <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={download}
          title="Hastanın tüm verilerini indir (KVKK başvurusu)"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-border text-text-body transition-colors hover:bg-neutral-track hover:text-text-primary cursor-pointer"
        >
          <Download className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={print}
          title="Aydınlatma metni ve rıza formunu yazdır"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-border text-text-body transition-colors hover:bg-neutral-track hover:text-text-primary cursor-pointer"
        >
          <Printer className="h-4 w-4" />
        </button>
        </div>
      </div>

      {!consents ? (
        <LoadState {...status} title="KVKK Kayıtları Yüklenemedi" size="row" className="my-3" />
      ) : (
        <>
          <div className="border-b border-neutral-grid py-3">
            <p className="text-[13px] font-medium text-text-primary">{CONSENT_LABELS[NOTICE]}</p>
            {consents.noticeAt ? (
              <p className="mt-0.5 text-xs text-text-secondary">{formatDateTime(consents.noticeAt)}</p>
            ) : (
              <button
                type="button"
                disabled={saving !== null}
                onClick={() => save(NOTICE, true)}
                className="mt-2 rounded-lg bg-green-800 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-60 cursor-pointer"
              >
                Verildi olarak işaretle
              </button>
            )}
          </div>
          {CONSENT_PURPOSES.map((purpose) => {
            const current = consents.current[purpose];
            return (
              <SettingsToggleRow
                key={purpose}
                title={CONSENT_LABELS[purpose]}
                description={
                  current
                    ? `${current.granted ? "Rıza verildi" : "Geri alındı"}: ${formatDateTime(current.recordedAt)}${current.recordedBy ? ` · ${current.recordedBy}` : ""}`
                    : "Rıza yok"
                }
                checked={current?.granted === true}
                disabled={saving !== null}
                onChange={(checked) => save(purpose, checked)}
              />
            );
          })}
          <p className="pt-3 text-[11px] text-text-secondary">
            Tedavi için rıza gerekmez. Hatırlatma e-postaları ve SMS mesajları yalnızca rıza veren hastalara gider.
          </p>
        </>
      )}
    </div>
  );
}
