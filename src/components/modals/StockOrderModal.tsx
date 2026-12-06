"use client";

import React, { useState } from "react";
import { useModal } from "./ModalContext";
import { X, ShoppingCart, Package, Building2, AlertCircle, CheckCircle2 } from "lucide-react";

export function StockOrderModal() {
  const { stockOrderData, closeStockOrderModal, showToast } = useModal();

  const [quantity, setQuantity] = useState<number>(5);
  const [supplier, setSupplier] = useState<string>("Meda Dental Deposu");
  const [urgency, setUrgency] = useState<"Normal" | "Acil" | "Kritik">("Normal");
  const [note, setNote] = useState<string>("");

  if (!stockOrderData.isOpen) return null;

  const suppliers = [
    "Meda Dental Deposu",
    "DentLab Dental Malzeme San.",
    "Güler Medikal Sağlık Ürünleri",
    "OMS Dental Tedarik Ltd.",
    "Dentasya Ecza & Depo",
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    closeStockOrderModal();
    showToast(
      `✓ ${supplier} firmasına ${quantity} ${stockOrderData.unit} "${stockOrderData.itemName}" siparişi başarıyla iletildi (${urgency}).`,
      "success"
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-[94%] max-h-[90vh] overflow-y-auto sm:max-w-md md:max-w-lg mx-auto rounded-2xl bg-neutral-white border border-neutral-border shadow-2xl flex flex-col text-text-primary">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-status-danger-bg dark:border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-soft text-green-600 dark:text-status-success-text">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-text-primary">
                Depo Siparişi Oluştur
              </h2>
              <p className="text-xs text-status-neutral-dot dark:text-text-secondary">
                Klinik malzeme ikmali ve tedarik talebi
              </p>
            </div>
          </div>
          <button
            onClick={closeStockOrderModal}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-icon-muted hover:text-text-body dark:hover:text-text-primary hover:bg-neutral-soft transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Material Info Card */}
          <div className="p-3.5 rounded-xl bg-neutral-surface border border-neutral-border/70 dark:border-neutral-border">
            <div className="flex items-start gap-3">
              <Package className="h-5 w-5 text-green-600 dark:text-status-success-text shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-bold text-text-primary">
                  {stockOrderData.itemName}
                </h3>
                <p className="text-[11px] text-status-neutral-dot dark:text-text-secondary mt-0.5">
                  Mevcut Stok:{" "}
                  <span className="font-semibold text-text-body">
                    {stockOrderData.currentQuantity} {stockOrderData.unit}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Quantity & Unit */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-1.5">
              Sipariş Edilecek Adet / Miktar
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="500"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                required
                className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3 py-2 text-xs text-text-primary outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600"
              />
              <span className="shrink-0 px-3 py-2 rounded-xl bg-neutral-soft text-status-neutral-text text-xs font-medium">
                {stockOrderData.unit || "Adet"}
              </span>
            </div>
          </div>

          {/* Supplier Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-1.5">
              Anlaşmalı Tedarikçi Depo
            </label>
            <select
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3 py-2 text-xs text-text-primary outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600"
            >
              {suppliers.map((s) => (
                <option key={s} value={s} className="dark:bg-neutral-white">
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Urgency */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-1.5">
              Aciliyet Durumu
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["Normal", "Acil", "Kritik"] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setUrgency(level)}
                  className={`py-1.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
                    urgency === level
                      ? level === "Kritik"
                        ? "bg-status-danger-text text-white border-status-danger-text shadow-xs dark:text-neutral-bg"
                        : level === "Acil"
                        ? "bg-status-warning-dot text-white border-status-warning-dot shadow-xs dark:text-neutral-bg"
                        : "bg-green-600 text-white border-green-600 shadow-xs"
                      : "bg-neutral-white text-text-body border-neutral-border hover:bg-neutral-surface"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-1.5">
              Sipariş / Sevkiyat Notu (Opsiyonel)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Örn: Saat 15:00'e kadar kliniğe ulaştırılması rica olunur..."
              className="w-full rounded-xl border border-neutral-border bg-neutral-white p-2.5 text-xs text-text-primary dark:placeholder-text-placeholder outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-status-danger-bg dark:border-neutral-border">
            <button
              type="button"
              onClick={closeStockOrderModal}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-status-neutral-text hover:bg-neutral-soft transition-colors"
            >
              İptal
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-sidebar-img-wave transition-colors shadow-sm"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Siparişi İlet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
