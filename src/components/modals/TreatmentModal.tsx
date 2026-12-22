"use client";

import { useBillingSettings } from "@/lib/use-billing-settings";
import React, { useState } from "react";
import { X, Stethoscope, CheckCircle2, AlertCircle, DollarSign, Clock, Hash, FileText } from "lucide-react";

export type { TreatmentItem } from "@/lib/treatment-catalog";
import type { TreatmentItem } from "@/lib/treatment-catalog";

interface TreatmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (treatment: TreatmentItem) => void;
  initialData?: TreatmentItem | null;
}

export function TreatmentModal(props: TreatmentModalProps) {
  if (!props.isOpen) return null;
  // Mounting the form fresh on each open (and per edited item) resets its fields.
  return <TreatmentModalForm key={props.initialData?.id ?? "new"} {...props} />;
}

function TreatmentModalForm({
  onClose,
  onSave,
  initialData,
}: TreatmentModalProps) {
  const isEditing = !!initialData;

  const [name, setName] = useState(initialData?.name ?? "");
  const [category, setCategory] = useState<TreatmentItem["category"]>(
    initialData?.category ?? "Restoratif"
  );
  const [tdbCode, setTdbCode] = useState(
    () => initialData?.tdbCode ?? `TDB-${Math.floor(1000 + Math.random() * 8999)}`
  );
  const [price, setPrice] = useState<number | string>(initialData?.price ?? "");
  const [currency, setCurrency] = useState(initialData?.currency || "TRY");
  const [durationMinutes, setDurationMinutes] = useState<number>(
    initialData?.durationMinutes || 30
  );
  const { defaultVat } = useBillingSettings();
  // null: the clinic's default VAT (Ayarlar > Fatura ve Ödeme), which may still be loading.
  const [pickedVat, setVatPercent] = useState<number | null>(initialData?.vatPercent ?? null);
  const vatPercent = pickedVat ?? defaultVat;
  const [description, setDescription] = useState(initialData?.description || "");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Lütfen tedavi adını giriniz.");
      return;
    }
    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      setError("Lütfen geçerli bir fiyat giriniz (0'dan büyük olmalı).");
      return;
    }

    const item: TreatmentItem = {
      id: initialData?.id || String(Date.now()),
      name: name.trim(),
      category,
      tdbCode: tdbCode.trim() || `TDB-${Math.floor(1000 + Math.random() * 8999)}`,
      price: numPrice,
      currency,
      durationMinutes: Number(durationMinutes) || 30,
      vatPercent,
      description: description.trim(),
    };

    onSave(item);
    onClose();
  };

  const categories: TreatmentItem["category"][] = [
    "Cerrahi",
    "Endodonti",
    "Restoratif",
    "Protez",
    "Periodontoloji",
    "Estetik",
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-[94%] max-h-[90vh] overflow-y-auto sm:max-w-lg md:max-w-xl mx-auto rounded-2xl bg-neutral-surface border border-neutral-border shadow-2xl flex flex-col text-text-primary">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-neutral-border bg-neutral-track/60 dark:bg-neutral-track">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-status-success-bg text-green-800 dark:text-status-success-text">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-serif font-bold text-text-primary">
                {isEditing ? "Tedavi Protokolünü Düzenle" : "Yeni Tedavi & Fiyat Tanımla"}
              </h2>
              <p className="text-xs text-text-secondary">
                {isEditing
                  ? "Klinik liste fiyatı ve tedavi parametrelerini güncelleyin"
                  : "TDB kataloğuna veya klinik listenize yeni işlem ekleyin"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-neutral-soft transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-status-danger-bg border border-status-danger-text/30 text-status-danger-text text-xs">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Treatment Name */}
          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1.5">
              Tedavi / İşlem Adı <span className="text-status-danger-text">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Örn: Kompozit Dolgu (Tek Yüzlü)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-neutral-border bg-neutral-surface px-3 py-2 text-xs text-text-primary placeholder-text-secondary/60 dark:placeholder-text-secondary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800"
            />
          </div>

          {/* Category & TDB Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1.5">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TreatmentItem["category"])}
                className="w-full rounded-xl border border-neutral-border bg-neutral-surface px-3 py-2 text-xs text-text-primary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800"
              >
                {categories.map((c) => (
                  <option key={c} value={c} className="dark:bg-neutral-white">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1.5">
                TDB Asgari Kodu
              </label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-secondary" />
                <input
                  type="text"
                  placeholder="TDB-1001"
                  value={tdbCode}
                  onChange={(e) => setTdbCode(e.target.value)}
                  className="w-full rounded-xl border border-neutral-border bg-neutral-surface pl-8 pr-3 py-2 text-xs text-text-primary font-mono outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800"
                />
              </div>
            </div>
          </div>

          {/* Price, Currency & VAT */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-text-primary mb-1.5">
                Klinik Liste Fiyatı <span className="text-status-danger-text">*</span>
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-secondary" />
                  <input
                    type="number"
                    min="1"
                    step="50"
                    required
                    placeholder="0.00"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full rounded-xl border border-neutral-border bg-neutral-surface pl-8 pr-3 py-2 text-xs font-mono font-bold text-text-primary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800"
                  />
                </div>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="rounded-xl border border-neutral-border bg-neutral-track px-2.5 py-2 text-xs font-bold text-text-primary outline-none focus:border-green-800"
                >
                  <option value="TRY" className="dark:bg-neutral-white">TRY (₺)</option>
                  <option value="USD" className="dark:bg-neutral-white">USD ($)</option>
                  <option value="EUR" className="dark:bg-neutral-white">EUR (€)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1.5">
                KDV Oranı
              </label>
              <select
                value={vatPercent}
                onChange={(e) => setVatPercent(Number(e.target.value))}
                className="w-full rounded-xl border border-neutral-border bg-neutral-surface px-3 py-2 text-xs text-text-primary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800"
              >
                <option value={10} className="dark:bg-neutral-white">%10 (Sağlık)</option>
                <option value={20} className="dark:bg-neutral-white">%20 (Standart)</option>
                <option value={0} className="dark:bg-neutral-white">%0 (Muaf)</option>
              </select>
            </div>
          </div>

          {/* Duration in Minutes */}
          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1.5">
              Tahmini Randevu Süresi
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[20, 30, 45, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDurationMinutes(mins)}
                  className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    durationMinutes === mins
                      ? "bg-green-800 text-white border-green-800 shadow-2xs"
                      : "bg-neutral-track hover:bg-neutral-border text-text-primary border-neutral-border"
                  }`}
                >
                  <Clock className="h-3 w-3 inline mr-1 text-text-secondary" />
                  {mins} dk
                </button>
              ))}
            </div>
          </div>

          {/* Description / Notes */}
          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1.5">
              Tedavi Açıklaması & Klinik Not
            </label>
            <textarea
              rows={2}
              placeholder="Tedavi endikasyonu, kullanılan malzeme veya hasta bilgilendirme notu..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-neutral-border bg-neutral-surface p-3 text-xs text-text-primary placeholder-text-secondary/60 dark:placeholder-text-secondary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-neutral-border bg-neutral-track hover:bg-neutral-border text-xs font-semibold text-text-primary transition-colors cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-800 hover:bg-green-700 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isEditing ? "Değişiklikleri Kaydet" : "Tedaviyi Ekle"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
