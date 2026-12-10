"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import EmptyState from "@/components/ui/EmptyState";
import {
  RotateCcw,
  Plus,
  Save,
  ArrowLeft,
  ArrowRight,
  Printer,
  Search,
  Trash2,
  Info,
  Pill,
  Check,
} from "lucide-react";
import { medicines } from "@/lib/mock-data";
import { PatientGate, useCurrentPatient } from "@/lib/current-patient";
import { PrescriptionItem } from "@/lib/types";
import { toTrDate } from "@/lib/account-client";
import { useAuth } from "@/lib/auth-context";
import { MAX_PRESCRIPTION_ITEMS } from "@/lib/prescription";
import { usePrescriptions } from "@/lib/prescriptions-client";
import { useClinicToday } from "@/lib/use-clinic-today";
import { useModal } from "@/components/modals/ModalContext";
import { maskTcNo } from "@/lib/mask";

export default function PatientRecetePage() {
  return (
    <PatientGate>
      <PatientRecetePageContent />
    </PatientGate>
  );
}

function PatientRecetePageContent() {
  const { showToast, openPrintPreview } = useModal();
  const params = useParams();
  const patientId = params?.id as string;

  const patient = useCurrentPatient();

  const fullNameUpper = `${patient.firstName} ${patient.lastName}`.toLocaleUpperCase("tr-TR");

  const { user, registeredUsers } = useAuth();
  const staff = registeredUsers.length > 0 ? registeredUsers : [user];
  const today = useClinicToday();
  const { prescriptions, savePrescription, deletePrescription } = usePrescriptions(patientId);

  // New prescription draft
  const [endikasyon, setEndikasyon] = useState("");
  const [dentistId, setDentistId] = useState("");
  const [tarihInput, setTarih] = useState("");
  const [draftItems, setPrescriptionItems] = useState<PrescriptionItem[]>([]);

  // null shows the draft; 0 is the newest saved prescription, 1 the one before...
  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const viewed = viewIndex === null ? null : (prescriptions[viewIndex] ?? null);
  const readOnly = viewed !== null;

  const tarih = viewed?.prescribedAt ?? (tarihInput || today?.iso || "");
  const protokolNo = viewed?.number ?? "Yeni reçete";
  const shownIndication = viewed ? (viewed.indication ?? "") : endikasyon;
  const shownDentistId = viewed?.dentistId ?? (dentistId || user.id);
  const dishekimi = viewed?.dentistName ?? staff.find((s) => s.id === shownDentistId)?.name ?? user.name;
  const prescriptionItems: PrescriptionItem[] = viewed
    ? viewed.items.map((item, i) => ({ ...item, id: String(i) }))
    : draftItems;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Tümü");



  // Categories
  const categories = ["Tümü", "Antibiyotik", "Ağrı Kesici", "Gargara", "Diğer"];

  // Categorize medicine
  const getCategory = (name: string): string => {
    const lower = name.toLowerCase();
    if (lower.includes("augmentin") || lower.includes("amoklavin") || lower.includes("klasid") || lower.includes("kroksil") || lower.includes("largopen")) {
      return "Antibiyotik";
    }
    if (lower.includes("arveles") || lower.includes("parol") || lower.includes("apranax") || lower.includes("majezik") || lower.includes("dolorex") || lower.includes("minoset")) {
      return "Ağrı Kesici";
    }
    if (lower.includes("gargara") || lower.includes("kloroben") || lower.includes("andorex") || lower.includes("tantum")) {
      return "Gargara";
    }
    return "Diğer";
  };

  // Filtered medicine list
  const filteredMedicines = medicines.filter((med) => {
    const matchesSearch = med.toLocaleLowerCase("tr-TR").includes(searchQuery.toLocaleLowerCase("tr-TR"));
    if (!matchesSearch) return false;
    if (selectedCategory === "Tümü") return true;
    return getCategory(med) === selectedCategory;
  });

  const addMedicineToPrescription = (medicineName: string) => {
    if (readOnly) {
      showToast("Kayıtlı reçete değiştirilemez. Yeni reçete için Temizle'ye basın.", "info");
      return;
    }
    if (prescriptionItems.length >= MAX_PRESCRIPTION_ITEMS) {
      showToast(`Reçeteye en fazla ${MAX_PRESCRIPTION_ITEMS} ilaç ekleyebilirsiniz.`, "info");
      return;
    }

    const lower = medicineName.toLowerCase();
    const isGargara = lower.includes("gargara");
    const isAnti = lower.includes("augmentin") || lower.includes("amoklavin") || lower.includes("largopen");

    const newItem: PrescriptionItem = {
      id: String(Date.now() + Math.random()),
      medicine: medicineName,
      dosage: isGargara ? "1 Şişe" : "1 Kutu",
      usage: isAnti ? "2x1 Tok" : isGargara ? "3x1" : "3x1 Tok",
      description: isAnti ? "12 saatte bir tok karnına" : isGargara ? "Yemek sonrası ağız çalkalama" : "Ağrı hissedildiğinde",
    };

    setPrescriptionItems((prev) => [...prev, newItem]);
    showToast(`✓ ${medicineName} reçeteye eklendi.`, "success");
  };

  const removePrescriptionItem = (id: string) => {
    setPrescriptionItems((prev) => prev.filter((item) => item.id !== id));
    showToast("İlaç reçeteden çıkarıldı.", "info");
  };

  const updateItem = (id: string, field: keyof PrescriptionItem, value: string) => {
    setPrescriptionItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handlePrint = () => {
    openPrintPreview({
      type: "prescription",
      title: "Reçete",
      patientName: fullNameUpper,
      date: toTrDate(tarih),
      doctorName: dishekimi,
      items: prescriptionItems.length > 0 ? prescriptionItems.map((item) => ({
        name: item.medicine,
        detail: `${item.dosage} - ${item.usage} (${item.description})`,
      })) : undefined,
      extraInfo: {
        "Protokol No": protokolNo,
        "Endikasyon": shownIndication || "-",
        "Hasta T.C.": maskTcNo(patient.tcNo) || "-",
        "Tesis": user.clinicName,
      },
    });
  };

  const handleSave = async () => {
    if (draftItems.length === 0) {
      showToast("Kaydetmek için reçeteye en az bir ilaç ekleyin.", "info");
      return;
    }
    try {
      const saved = await savePrescription({
        prescribedAt: tarih,
        dentistId: shownDentistId,
        indication: endikasyon.trim() || undefined,
        items: draftItems.map(({ medicine, dosage, usage, description }) => ({ medicine, dosage, usage, description })),
      });
      setPrescriptionItems([]);
      setEndikasyon("");
      setViewIndex(0);
      showToast(`✓ Reçete ${saved.number} numarasıyla kaydedildi.`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Reçete kaydedilemedi.", "error");
    }
  };

  const handleDelete = async () => {
    if (!viewed) return;
    try {
      await deletePrescription(viewed.id);
      setViewIndex(null);
      showToast(`Reçete ${viewed.number} silindi.`, "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Reçete silinemedi.", "error");
    }
  };

  /** Starts a new prescription with the items of the one on screen. */
  const handleCopy = () => {
    if (!viewed) return;
    setPrescriptionItems(viewed.items.map((item, i) => ({ ...item, id: `${Date.now()}-${i}` })));
    setEndikasyon(viewed.indication ?? "");
    setViewIndex(null);
    showToast("Reçete yeni reçeteye kopyalandı.", "info");
  };


  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* ========================================================= */}
      {/* LEFT PANEL: Reçete Tablosu ve Detayları (8 cols) */}
      {/* ========================================================= */}
      <div className="lg:col-span-8 flex flex-col rounded-[16px] bg-neutral-surface p-6 shadow-xs border border-neutral-border space-y-5">
        {/* Header: Title + Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-border">
          <div className="flex items-center gap-2.5">
            <Pill className="h-5 w-5 text-green-800 dark:text-status-success-text" />
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-text-primary tracking-tight">
              Reçete
            </h2>
            <span className="rounded-full bg-status-success-bg border border-event-green-border px-2.5 py-0.5 text-xs font-semibold text-status-success-text">
              {readOnly ? `${prescriptions.length - (viewIndex ?? 0)}. reçete / ${prescriptions.length}` : `${prescriptionItems.length} / ${MAX_PRESCRIPTION_ITEMS} İlaç`}
            </span>
          </div>

          {/* Toolbar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              title={readOnly ? "Yeni Reçete" : "Temizle"}
              onClick={() => {
                if (readOnly) {
                  setViewIndex(null);
                  return;
                }
                setPrescriptionItems([]);
                showToast("Reçete temizlendi.", "info");
              }}
              className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer dark:text-text-primary dark:hover:bg-neutral-soft disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RotateCcw className="h-4 w-4 text-text-secondary" />
            </button>
            <button
              type="button"
              onClick={() => addMedicineToPrescription("Parol 500 mg 20 tablet")}
              title="Hızlı Parol Ekle"
              disabled={readOnly}
              className="rounded-lg bg-green-800 p-2 text-white shadow-2xs hover:bg-green-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              title="Önceki Reçete"
              disabled={prescriptions.length === 0 || viewIndex === prescriptions.length - 1}
              onClick={() => setViewIndex((i) => (i === null ? 0 : i + 1))}
              className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer dark:text-text-primary dark:hover:bg-neutral-soft disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="h-4 w-4 text-text-secondary" />
            </button>
            <button
              type="button"
              title={viewIndex === 0 ? "Yeni Reçete" : "Sonraki Reçete"}
              disabled={viewIndex === null}
              onClick={() => setViewIndex((i) => (i ? i - 1 : null))}
              className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer dark:text-text-primary dark:hover:bg-neutral-soft disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowRight className="h-4 w-4 text-text-secondary" />
            </button>
            <button
              type="button"
              title="Yazdır"
              onClick={handlePrint}
              className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer dark:text-text-primary dark:hover:bg-neutral-soft disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Printer className="h-4 w-4 text-text-secondary" />
            </button>
          </div>
        </div>

        {/* Prescription Metadata Info Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-neutral-border bg-neutral-white/70 p-3 text-xs dark:bg-neutral-white">
          <div>
            <span className="block text-text-secondary font-medium">Protokol No</span>
            <input
              type="text"
              value={protokolNo}
              readOnly
              className="mt-0.5 font-serif font-bold text-text-primary bg-transparent outline-none w-full"
            />
          </div>
          <div>
            <span className="block text-text-secondary font-medium">Reçete Tarihi</span>
            <input
              type="date"
              value={tarih}
              readOnly={readOnly}
              onChange={(e) => setTarih(e.target.value)}
              className="mt-0.5 font-medium text-text-primary bg-transparent outline-none w-full"
            />
          </div>
          <div>
            <span className="block text-text-secondary font-medium">Yazan Dişhekimi</span>
            {readOnly ? (
              <span className="mt-0.5 block font-medium text-text-primary">{dishekimi}</span>
            ) : (
              <select
                value={shownDentistId}
                onChange={(e) => setDentistId(e.target.value)}
                className="mt-0.5 font-medium text-text-primary bg-transparent outline-none w-full dark:bg-neutral-white"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <span className="block text-text-secondary font-medium">Endikasyon / Tanı</span>
            <input
              type="text"
              value={shownIndication}
              readOnly={readOnly}
              placeholder="Örn: Akut dental enfeksiyon"
              onChange={(e) => setEndikasyon(e.target.value)}
              className="mt-0.5 font-medium text-text-primary bg-transparent outline-none w-full truncate"
            />
          </div>
        </div>

        {/* Prescription Table */}
        <div className="overflow-x-auto rounded-xl border border-neutral-border bg-neutral-white">
          <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-neutral-border bg-neutral-track/60 text-text-secondary dark:bg-neutral-track/80">
                <th className="py-2.5 px-3 w-8 font-semibold">#</th>
                <th className="py-2.5 px-3 font-semibold">İlaç Adı</th>
                <th className="py-2.5 px-3 font-semibold w-24">Dozaj / Adet</th>
                <th className="py-2.5 px-3 font-semibold w-28">Kullanım</th>
                <th className="py-2.5 px-3 font-semibold">Açıklama / Talimat</th>
                <th className="py-2.5 px-2 text-center w-12">Sil</th>
              </tr>
            </thead>
            <tbody>
              {prescriptionItems.length > 0 ? (
                prescriptionItems.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="border-b border-neutral-border hover:bg-highlight-price-bg/40 transition-colors dark:hover:bg-highlight-price-bg/50"
                  >
                    <td className="py-2.5 px-3 font-semibold text-text-placeholder">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-text-primary">
                      {item.medicine}
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={item.dosage}
                        readOnly={readOnly}
                        onChange={(e) => updateItem(item.id, "dosage", e.target.value)}
                        className="w-full rounded-lg border border-neutral-border bg-neutral-white px-2 py-1 text-xs text-text-body outline-none focus:border-green-800"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={item.usage}
                        readOnly={readOnly}
                        onChange={(e) => updateItem(item.id, "usage", e.target.value)}
                        className="w-full rounded-lg border border-neutral-border bg-neutral-white px-2 py-1 text-xs text-text-body outline-none focus:border-green-800"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={item.description}
                        readOnly={readOnly}
                        onChange={(e) => updateItem(item.id, "description", e.target.value)}
                        className="w-full rounded-lg border border-neutral-border bg-neutral-white px-2 py-1 text-xs text-text-body outline-none focus:border-green-800"
                      />
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => removePrescriptionItem(item.id)}
                          className="text-text-placeholder hover:text-status-danger-text transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : null}
            </tbody>
          </table>

          {prescriptionItems.length === 0 && (
            <div className="py-12">
              <EmptyState
                icon="pill"
                message="Reçetede henüz ilaç bulunmuyor. Sağdaki listeden ilaç seçebilirsiniz."
              />
            </div>
          )}
        </div>

        {/* Bilgilendirme Notu ("En fazla 6-7 ilaç ekleyiniz") */}
        <div className="flex items-center gap-2.5 rounded-xl bg-highlight-price-bg border border-highlight-price-border p-3.5 text-xs text-status-warning-text font-medium">
          <Info className="h-4 w-4 text-status-warning-text shrink-0" />
          <span>
            En fazla 7 ilaç ekleyiniz. Günde kaç defa ve nasıl kullanılacağını (aç/tok) reçete tablosu üzerinde düzenleyebilirsiniz.
          </span>
        </div>

        {/* Alt Butonlar: Reçete Yazdır ve Kaydet */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-border">
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-xl border border-neutral-border bg-neutral-white px-5 py-2.5 text-sm font-medium text-text-primary shadow-2xs transition-colors hover:bg-neutral-bg cursor-pointer"
          >
            <Printer className="h-4 w-4 text-text-secondary" />
            <span>Reçete Yazdır</span>
          </button>

{readOnly ? (
            <>
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center gap-2 rounded-xl border border-neutral-border bg-neutral-white px-5 py-2.5 text-sm font-medium text-status-danger-text shadow-2xs transition-colors hover:bg-status-danger-bg cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>Sil</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-2 rounded-xl bg-green-800 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-green-700 cursor-pointer"
              >
                <Plus className="h-4 w-4 text-white" />
                <span>Yeni Reçeteye Kopyala</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-2 rounded-xl bg-green-800 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-green-700 cursor-pointer"
            >
              <Save className="h-4 w-4 text-white" />
              <span>Kaydet</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* RIGHT PANEL: İlaç Listesi Hızlı Arama & Seçim Kartı (4 cols) */}
      {/* ========================================================= */}
      <div className="lg:col-span-4 flex flex-col rounded-[16px] bg-neutral-surface p-6 shadow-xs border border-neutral-border space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-neutral-border">
          <h3 className="text-lg font-serif font-bold text-text-primary tracking-tight">
            İlaç Listesi
          </h3>
          <span className="rounded-full bg-neutral-track px-2.5 py-0.5 text-xs font-semibold text-text-body">
            {medicines.length} İlaç
          </span>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            type="text"
            placeholder="İlaç ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white pl-9 pr-3 text-xs sm:text-sm text-text-primary placeholder-text-placeholder outline-none transition focus:border-green-800"
          />
        </div>

        {/* Categories Pills */}
        <div className="flex flex-wrap gap-1.5 pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "bg-green-800 text-white"
                  : "bg-neutral-white border border-neutral-border text-text-secondary hover:bg-neutral-soft"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Medicine List */}
        <div className="max-h-[500px] overflow-y-auto space-y-2 pr-1 scrollbar-thin">
          {filteredMedicines.map((med, index) => {
            const cat = getCategory(med);
            const isAdded = prescriptionItems.some((item) => item.medicine === med);

            return (
              <div
                key={index}
                onClick={() => !isAdded && addMedicineToPrescription(med)}
                className={`group flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-all cursor-pointer ${
                  isAdded
                    ? "border-event-green-border bg-status-success-bg/50 text-status-success-text"
                    : "border-neutral-border bg-neutral-white hover:border-green-800/30 hover:bg-neutral-bg/60 dark:hover:bg-neutral-bg"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs sm:text-sm font-medium text-text-primary group-hover:text-green-800 dark:group-hover:text-status-success-text">
                    {med}
                  </p>
                  <span className="inline-block mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-text-placeholder">
                    {cat}
                  </span>
                </div>

                <button
                  type="button"
                  title={isAdded ? "Reçetede Mevcut" : "Reçeteye Ekle"}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    isAdded
                      ? "bg-status-success-text text-white dark:text-neutral-bg"
                      : "bg-neutral-track text-text-body group-hover:bg-green-800 group-hover:text-white"
                  }`}
                >
                  {isAdded ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            );
          })}

          {filteredMedicines.length === 0 && (
            <div className="py-8 text-center text-xs text-text-secondary">
              Aranan kriterlere uygun ilaç bulunamadı.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
