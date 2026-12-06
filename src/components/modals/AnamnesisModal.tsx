"use client";

import React, { useState } from "react";
import { X, AlertTriangle, CheckCircle2, HeartPulse } from "lucide-react";
import { useModal } from "./ModalContext";
import {
  ANAMNESIS_ALLERGIES,
  ANAMNESIS_DISEASES,
  type Anamnesis,
  type AnamnesisAllergy,
  type AnamnesisDisease,
} from "@/lib/medical-records";
import { usePatientAnamnesis, type AnamnesisDraft } from "@/lib/medical-records-client";

export function AnamnesisModal() {
  const { anamnesisData } = useModal();
  if (!anamnesisData.isOpen || !anamnesisData.patientId) return null;
  return <AnamnesisLoader key={anamnesisData.patientId} patientId={anamnesisData.patientId} />;
}

function AnamnesisLoader({ patientId }: { patientId: string }) {
  const { anamnesis, saveAnamnesis } = usePatientAnamnesis(patientId);
  if (!anamnesis) return null;
  return <AnamnesisForm initial={anamnesis} onSave={saveAnamnesis} />;
}

function toggle<T>(list: T[], item: T, on: boolean): T[] {
  return on ? [...list, item] : list.filter((i) => i !== item);
}

function AnamnesisForm({ initial, onSave }: { initial: Anamnesis; onSave: (draft: AnamnesisDraft) => Promise<Anamnesis> }) {
  const { anamnesisData, closeAnamnesisModal, showToast } = useModal();
  const [diseases, setDiseases] = useState<AnamnesisDisease[]>(initial.diseases);
  const [allergies, setAllergies] = useState<AnamnesisAllergy[]>(initial.allergies);
  const [bloodThinner, setBloodThinner] = useState(initial.bloodThinner);
  const [isPregnant, setIsPregnant] = useState(initial.pregnant);
  const [currentMedications, setCurrentMedications] = useState(initial.medications);
  const [doctorNotes, setDoctorNotes] = useState(initial.notes);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ diseases, allergies, bloodThinner, pregnant: isPregnant, medications: currentMedications, notes: doctorNotes });
      showToast(`✓ ${anamnesisData.patientName} anamnez kaydı güncellendi.`, "success");
      closeAnamnesisModal();
    } catch (err) {
      showToast(`Anamnez kaydedilemedi: ${(err as Error).message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={closeAnamnesisModal}
    >
      <div
        className="w-[94%] max-h-[90vh] overflow-y-auto sm:max-w-lg md:max-w-2xl mx-auto rounded-2xl bg-neutral-white p-4 sm:p-6 shadow-2xl border border-neutral-border text-text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-border">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-status-danger-text/10 text-status-danger-text">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Tıbbi Anamnez & Sağlık Geçmişi</h2>
              <p className="text-xs text-status-neutral-dot dark:text-text-secondary">
                {anamnesisData.patientName}
                {initial.updatedAt
                  ? ` · Son güncelleme ${new Date(initial.updatedAt).toLocaleDateString("tr-TR")}${initial.updatedByName ? `, ${initial.updatedByName}` : ""}`
                  : " · Henüz kayıt yok"}
              </p>
            </div>
          </div>
          <button
            onClick={closeAnamnesisModal}
            className="p-1.5 rounded-lg text-text-icon-muted hover:text-text-body dark:hover:text-text-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="mt-5 space-y-5 text-xs">
          {/* Critical Alerts Banner */}
          {(allergies.includes("penicillin") || allergies.includes("localAnesthesia") || bloodThinner) && (
            <div className="p-3.5 rounded-xl bg-neutral-surface dark:bg-event-red-bg/40 border border-event-yellow-border dark:border-event-red-border/60 flex items-start gap-3 text-status-warning-text">
              <AlertTriangle className="h-5 w-5 text-status-warning-dot shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">Kritik Tıbbi Uyarı:</strong>
                <span className="text-[11px] leading-tight opacity-90">
                  Hastada penisilin/anestezi hassasiyeti veya kanama riski işaretlenmiştir. Cerrahi ve enjeksiyon öncesi protokolleri kontrol ediniz.
                </span>
              </div>
            </div>
          )}

          {/* 1. Sistemik Hastalıklar */}
          <div>
            <h4 className="font-bold text-text-primary uppercase tracking-wider text-[11px] mb-2.5">
              1. Sistemik Rahatsızlıklar
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ANAMNESIS_DISEASES.map((item) => (
                <label
                  key={item.key}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer select-none transition-all ${
                    diseases.includes(item.key)
                      ? "bg-neutral-soft border-status-success-dot text-green-600 dark:text-green-200 font-semibold"
                      : "border-neutral-border bg-neutral-white hover:bg-neutral-surface"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={diseases.includes(item.key)}
                    onChange={(e) =>
                      setDiseases(toggle(diseases, item.key, e.target.checked))
                    }
                    className="rounded accent-green-600"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 2. İlaç ve Madde Alerjileri */}
          <div>
            <h4 className="font-bold text-text-primary uppercase tracking-wider text-[11px] mb-2.5">
              2. İlaç & Madde Alerjileri
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ANAMNESIS_ALLERGIES.map((item) => (
                <label
                  key={item.key}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer select-none transition-all ${
                    allergies.includes(item.key)
                      ? "bg-neutral-bg dark:bg-event-red-bg/40 border-status-danger-text text-status-danger-text dark:text-text-body font-semibold"
                      : "border-neutral-border bg-neutral-white hover:bg-neutral-surface"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={allergies.includes(item.key)}
                    onChange={(e) =>
                      setAllergies(toggle(allergies, item.key, e.target.checked))
                    }
                    className="rounded accent-status-danger-text"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 3. Özel Durumlar (Kan sulandırıcı & Hamilelik) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer select-none ${
              bloodThinner
                ? "bg-neutral-surface dark:bg-event-red-bg/40 border-event-yellow-border font-semibold"
                : "border-neutral-border bg-neutral-white"
            }`}>
              <input
                type="checkbox"
                checked={bloodThinner}
                onChange={(e) => setBloodThinner(e.target.checked)}
                className="rounded accent-status-warning-dot"
              />
              <span>Kan Sulandırıcı Kullanıyor (Kanama Riski)</span>
            </label>

            <label className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer select-none ${
              isPregnant
                ? "bg-neutral-surface dark:bg-event-purple-bg/40 border-status-info-dot font-semibold"
                : "border-neutral-border bg-neutral-white"
            }`}>
              <input
                type="checkbox"
                checked={isPregnant}
                onChange={(e) => setIsPregnant(e.target.checked)}
                className="rounded accent-status-info-dot"
              />
              <span>Hamilelik / Emzirme Döneminde</span>
            </label>
          </div>

          {/* 4. Düzenli Kullanılan İlaçlar */}
          <div>
            <label className="block font-semibold mb-1 text-text-body">
              Düzenli Kullanılan İlaçlar
            </label>
            <input
              type="text"
              value={currentMedications}
              onChange={(e) => setCurrentMedications(e.target.value)}
              placeholder="Örn: Tansiyon ilacı, insülin, vitamin..."
              className="w-full h-10 rounded-xl border border-neutral-border bg-neutral-surface dark:text-text-primary dark:placeholder-text-placeholder px-3 outline-none"
            />
          </div>

          {/* 5. Hekim Tıbbi Notu */}
          <div>
            <label className="block font-semibold mb-1 text-text-body">
              Hekim Klinik Uyarı Notu
            </label>
            <textarea
              rows={2}
              value={doctorNotes}
              onChange={(e) => setDoctorNotes(e.target.value)}
              className="w-full rounded-xl border border-neutral-border bg-neutral-surface dark:text-text-primary dark:placeholder-text-placeholder p-2.5 outline-none resize-none leading-relaxed"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-border">
            <button
              type="button"
              onClick={closeAnamnesisModal}
              className="px-4 py-2 rounded-xl border border-neutral-border text-status-neutral-text hover:bg-neutral-surface"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={saving}
              className="disabled:opacity-60 flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-sidebar-img-wave text-white font-bold transition-colors shadow-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              Anamnez Formunu Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
