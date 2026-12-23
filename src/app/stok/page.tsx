"use client";

import React, { useState } from "react";
import BannerHeader from "@/components/layout/BannerHeader";
import {
  Package,
  AlertTriangle,
  Plus,
  CheckCircle2,
  ShoppingCart,
  Pencil,
  Trash2,
  Search,
  RotateCcw,
  PlusCircle,
  MinusCircle,
  Building2,
  Filter,
  Boxes,
  Barcode,
  Printer,
  Calendar,
  Layers,
  Tag,
  Check,
  ChevronRight,
  Warehouse,
  Coins,
  ArrowUpDown,
} from "lucide-react";
import { StockLabelsDocument, type LabelItem } from "@/components/documents/StockLabelsDocument";
import { useModal } from "@/components/modals/ModalContext";
import { formatCurrency, cn } from "@/lib/utils";
import { amountInputProps, formatAmountInput, parseAmount } from "@/lib/amount";
import { stockStatus, type StockItem, type UnitConversion } from "@/lib/stock";
import { useStock } from "@/lib/stock-client";

export default function StokPage() {
  const { showToast, openStockOrderModal, openPrintDocument } = useModal();
  const [activeTab, setActiveTab] = useState<"stok-karti" | "liste">("stok-karti");
  const { items, suppliers, saveItem, adjustQuantity, deleteItem } = useStock();

  // Tab 2 Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tümü");
  const [statusFilter, setStatusFilter] = useState<"Tümü" | "Kritik" | "Normal">("Tümü");

  // Edit / Form State for Stok Kartı Form
  const [editingId, setEditingId] = useState<string | null>(null);

  // 1. Ürün / Malzeme Bilgileri
  const [name, setName] = useState("");
  const [barcode, setBarcode] = useState("");
  const [category, setCategory] = useState<StockItem["category"]>("Cerrahi");
  const [brand, setBrand] = useState("");
  const [trackingType, setTrackingType] = useState<StockItem["trackingType"]>("Normal");
  const [itemType, setItemType] = useState<StockItem["itemType"]>("El Aleti & Cerrahi");
  const [consumptionType, setConsumptionType] = useState<StockItem["consumptionType"]>("Normal");

  // 2. Stok & Fiyatlama
  const [quantity, setQuantity] = useState<string>("0");
  const [unit, setUnit] = useState("Adet");
  const [minThreshold, setMinThreshold] = useState<string>("5");
  const [purchasePrice, setPurchasePrice] = useState<string>("");
  const [taxRate, setTaxRate] = useState<number>(20);
  const [currency, setCurrency] = useState("TRY");
  const [usageUnit, setUsageUnit] = useState("Adet");
  const [usagePrice, setUsagePrice] = useState<string>("");

  // 3. Tedarikçi & Depo
  const [supplier, setSupplier] = useState("");
  const [shelfLocation, setShelfLocation] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [altBarcode, setAltBarcode] = useState("");
  const [lotNo, setLotNo] = useState("");
  const [notes, setNotes] = useState("");
  const [unitConversions, setUnitConversions] = useState<UnitConversion[]>([
    { purchaseUnit: "Kutu", usageUnit: "Adet", multiplier: 100 },
    { purchaseUnit: "Paket", usageUnit: "Adet", multiplier: 10 },
    { purchaseUnit: "Adet", usageUnit: "Adet", multiplier: 1 },
  ]);

  // Delete State
  const [itemToDelete, setItemToDelete] = useState<StockItem | null>(null);


  // Reset form to blank
  const handleResetForm = () => {
    setEditingId(null);
    setName("");
    setBarcode(`DNTS-${Math.floor(100 + Math.random() * 900)}`);
    setCategory("Restoratif");
    setBrand("");
    setTrackingType("Normal");
    setItemType("Sarf Malzeme");
    setConsumptionType("Normal");
    setQuantity("10");
    setUnit("Kutu");
    setMinThreshold("5");
    setPurchasePrice("150");
    setTaxRate(10);
    setCurrency("TRY");
    setUsageUnit("Adet");
    setUsagePrice("15");
    setSupplier("");
    setShelfLocation("Dolap A-1");
    setExpiryDate("");
    setAltBarcode("");
    setNotes("");
    showToast("Stok kartı formu yeni ürün girişi için hazırlandı.", "info");
  };

  // Load an existing item into form
  const handleLoadItemToForm = (item: StockItem) => {
    setEditingId(item.id);
    setName(item.name);
    setBarcode(item.barcode || `DNTS-${item.id}`);
    setCategory(item.category);
    setBrand(item.brand || "");
    setTrackingType(item.trackingType || "Normal");
    setItemType(item.itemType || "Sarf Malzeme");
    setConsumptionType(item.consumptionType || "Normal");
    setQuantity(String(item.quantity));
    setUnit(item.unit);
    setMinThreshold(String(item.minThreshold));
    setPurchasePrice(formatAmountInput(item.purchasePrice || 0));
    setTaxRate(item.taxRate || 10);
    setCurrency(item.currency || "TRY");
    setUsageUnit(item.usageUnit || item.unit);
    setUsagePrice(formatAmountInput(item.usagePrice || item.purchasePrice || 0));
    setSupplier(item.supplier);
    setShelfLocation(item.shelfLocation || "Dolap A-1");
    setExpiryDate(item.expiryDate || "");
    setAltBarcode(item.altBarcode || "");
    setLotNo(item.lotNo || "");
    setNotes(item.notes || "");
    if (item.unitConversions && item.unitConversions.length > 0) {
      setUnitConversions(item.unitConversions);
    }

    setActiveTab("stok-karti");
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(`"${item.name}" stok kartı düzenleme modunda açıldı.`, "info");
  };

  // Submit / Save Stok Kartı
  const handleSaveStokKarti = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast("Lütfen malzeme adını giriniz.", "error");
      return;
    }

    const numQty = parseAmount(quantity) ?? 0;
    const numMin = parseAmount(minThreshold) ?? 0;
    const numPrice = parseAmount(purchasePrice) ?? 0;
    const numUsagePrice = parseAmount(usagePrice) || numPrice;

    try {
      const saved = await saveItem(editingId, {
        name: name.trim(),
        barcode,
        category,
        brand,
        trackingType,
        itemType,
        consumptionType,
        quantity: numQty,
        unit,
        minThreshold: numMin,
        purchasePrice: numPrice,
        taxRate,
        currency,
        usageUnit,
        usagePrice: numUsagePrice,
        supplier: supplier.trim(),
        shelfLocation,
        expiryDate,
        altBarcode,
        lotNo,
        notes,
        unitConversions,
      });
      setEditingId(saved.id);
      showToast(
        editingId ? `✓ "${saved.name}" stok kartı başarıyla güncellendi.` : `✓ "${saved.name}" yeni stok kartı olarak kaydedildi.`,
        "success",
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Stok kartı kaydedilemedi.", "error");
    }
  };

  // Quick Inline Quantity Change (+ / -), saved as a stock movement
  const handleQuickAdjustQuantity = async (id: string, delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const target = await adjustQuantity(id, delta);
      showToast(`✓ "${target.name}" miktarı: ${target.quantity} ${target.unit}`, target.status === "Kritik" ? "error" : "success");
      if (editingId === id) setQuantity(String(target.quantity));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Miktar güncellenemedi.", "error");
    }
  };

  const printLabels = (labels: LabelItem[]) => openPrintDocument({ title: "Stok Barkod Etiketi", content: <StockLabelsDocument items={labels} /> });

  const handlePrintBarcode = () => {
    if (!name.trim()) {
      showToast("Lütfen malzeme adını giriniz.", "error");
      return;
    }
    printLabels([{ name: name.trim(), barcode, altBarcode, brand, unit, expiryDate, lotNo }]);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    const target = itemToDelete;
    try {
      await deleteItem(target.id);
      if (editingId === target.id) handleResetForm();
      showToast(`✓ "${target.name}" stok listesinden kaldırıldı.`, "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Stok kartı silinemedi.", "error");
    } finally {
      setItemToDelete(null);
    }
  };

  // Calculations for Tab 2
  const filtered = items.filter((it) => {
    if (selectedCategory !== "Tümü" && it.category !== selectedCategory) return false;
    if (statusFilter !== "Tümü" && it.status !== statusFilter) return false;
    if (
      search.trim() &&
      !it.name.toLowerCase().includes(search.toLowerCase()) &&
      !(it.barcode && it.barcode.toLowerCase().includes(search.toLowerCase())) &&
      !(it.brand && it.brand.toLowerCase().includes(search.toLowerCase())) &&
      !(it.supplier && it.supplier.toLowerCase().includes(search.toLowerCase()))
    )
      return false;
    return true;
  });

  const totalStockCount = items.reduce((sum, it) => sum + it.quantity, 0);
  const criticalItems = items.filter((it) => it.status === "Kritik");
  const normalItems = items.filter((it) => it.status === "Normal");
  const totalStockValue = items.reduce(
    (sum, it) => sum + (it.purchasePrice || 0) * it.quantity,
    0
  );

  const isCurrentStatusCritical = stockStatus(parseAmount(quantity) ?? 0, parseAmount(minThreshold) ?? 0) === "Kritik";

  return (
    <div className="flex flex-col gap-6">
      {/* Banner */}
      <BannerHeader
        title={activeTab === "stok-karti" ? "Stok Kartı" : "Stok & Envanter Yönetimi"}
        description={
          activeTab === "stok-karti"
            ? "Klinik stok bilgilerini kaydedin ve yönetin."
            : "Malzeme adetleri, kritik stok seviyeleri ve anlık tüketim takibi."
        }
        breadcrumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: "Stok", href: "#" },
          { label: activeTab === "stok-karti" ? "Stok Kartı" : "Stok Listesi & Hareketler" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {activeTab === "stok-karti" ? (
              <>
                <button
                  type="button"
                  onClick={handlePrintBarcode}
                  className="flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-track hover:bg-neutral-border px-3.5 py-2.5 text-xs font-semibold text-text-primary transition-colors shadow-2xs cursor-pointer"
                >
                  <Barcode className="h-4 w-4 text-text-secondary" />
                  Barkod & Etiket Yazdır
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("liste")}
                  className="flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-surface hover:bg-neutral-soft px-3.5 py-2.5 text-xs font-semibold text-text-primary transition-colors shadow-2xs cursor-pointer"
                >
                  <Boxes className="h-4 w-4 text-text-secondary" />
                  Stok Listesini Gör ({items.length})
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => printLabels(filtered)}
                  disabled={filtered.length === 0}
                  title="Listede görünen malzemelerin etiketleri"
                  className="flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-track hover:bg-neutral-border px-3.5 py-2.5 text-xs font-semibold text-text-primary transition-colors shadow-2xs cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Barcode className="h-4 w-4 text-text-secondary" />
                  Etiketleri Yazdır ({filtered.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openStockOrderModal(
                      criticalItems.length > 0 ? criticalItems[0].name : "Toplu İkmal Siparişi",
                      criticalItems.length > 0 ? criticalItems[0].quantity : 0,
                      criticalItems.length > 0 ? criticalItems[0].unit : "Kutu"
                    )
                  }
                  className="flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-track hover:bg-neutral-border px-3.5 py-2.5 text-xs font-semibold text-text-primary transition-colors shadow-2xs cursor-pointer"
                >
                  <ShoppingCart className="h-4 w-4 text-text-secondary" />
                  Sipariş Oluştur
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleResetForm();
                    setActiveTab("stok-karti");
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-green-800 hover:bg-green-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors shadow-sm cursor-pointer dark:hover:bg-green-500"
                >
                  <Plus className="h-4 w-4" />
                  Yeni Stok Kartı
                </button>
              </>
            )}
          </div>
        }
      />

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-border pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("stok-karti")}
            className={cn(
              "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
              activeTab === "stok-karti"
                ? "bg-green-800 text-white shadow-xs"
                : "bg-neutral-surface text-text-secondary hover:bg-neutral-soft hover:text-text-primary border border-neutral-border"
            )}
          >
            <Package className="h-4 w-4" />
            <span>Stok Kartı (Yeni / Düzenle)</span>
            {editingId && (
              <span className="rounded-full bg-status-success-bg text-status-success-text text-[10px] px-2 py-0.5 font-bold">
                Düzenleniyor
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("liste")}
            className={cn(
              "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
              activeTab === "liste"
                ? "bg-green-800 text-white shadow-xs"
                : "bg-neutral-surface text-text-secondary hover:bg-neutral-soft hover:text-text-primary border border-neutral-border"
            )}
          >
            <Boxes className="h-4 w-4" />
            <span>Stok Listesi & Hareketler</span>
            <span className="rounded-full bg-neutral-track text-text-primary text-[10px] px-2 py-0.5 font-bold">
              {items.length}
            </span>
          </button>
        </div>

        {activeTab === "stok-karti" && editingId && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-secondary">
              Stok Kartı Düzenleniyor (ID: #{editingId.slice(-4)})
            </span>
            <button
              type="button"
              onClick={handleResetForm}
              className="text-xs font-semibold text-status-danger-text hover:underline cursor-pointer"
            >
              Yeni Ürüne Geç
            </button>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: STOK KARTI (Figma node 7:5542 - 3 Kartlık Form)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === "stok-karti" && (
        <form onSubmit={handleSaveStokKarti} className="flex flex-col gap-6">
          {/* KART 1: Ürün / Malzeme Bilgileri */}
          <div className="rounded-2xl bg-neutral-surface p-6 border border-neutral-border shadow-xs">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-neutral-border">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-800 dark:bg-neutral-white dark:text-status-success-text">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-text-primary">
                    1. Ürün / Malzeme Bilgileri
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Malzeme adı, barkod, kategori ve marka tanımları
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-text-secondary bg-neutral-track px-2.5 py-1 rounded-lg">
                Malzeme & Barkod
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Malzeme Adı (Ad) */}
              <div className="lg:col-span-2 flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Malzeme / Ürün Adı <span className="text-status-danger-text">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Örn: Aeratör Sterilizasyon Başlığı veya 3M Filtek Kompozit"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* Barkod / Stok Kodu */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Stok Kodu / Barkod
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="DNTS-309"
                    className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white pl-3.5 pr-8 text-sm tabular-nums text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                  />
                  <Barcode className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
                </div>
              </div>

              {/* Kategori */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as typeof category)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                >
                  <option value="Restoratif">Restoratif</option>
                  <option value="Anestezi">Anestezi</option>
                  <option value="Endodonti">Endodonti</option>
                  <option value="Sarf Malzeme">Sarf Malzeme</option>
                  <option value="Protez">Protez</option>
                  <option value="Cerrahi">Cerrahi</option>
                </select>
              </div>

              {/* Marka */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Üretici / Marka
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Örn: 3M ESPE, Septodont, W&H"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* Takip Tipi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Takip Tipi
                </label>
                <select
                  value={trackingType}
                  onChange={(e) => setTrackingType(e.target.value as typeof trackingType)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                >
                  <option value="Normal">Normal Adet Takibi</option>
                  <option value="Seri No Takibi">Seri No Takibi</option>
                  <option value="Parti / Lot Takibi">Parti / Lot Takibi</option>
                </select>
              </div>

              {/* Malzeme Tipi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Malzeme Tipi
                </label>
                <select
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value as typeof itemType)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800"
                >
                  <option value="Sarf Malzeme">Sarf Malzeme</option>
                  <option value="El Aleti & Cerrahi">El Aleti & Cerrahi</option>
                  <option value="Tıbbi Cihaz">Tıbbi Cihaz Parçası</option>
                  <option value="İlaç & Anestezi">İlaç & Anestezi</option>
                  <option value="Laboratuvar Malzemesi">Laboratuvar Malzemesi</option>
                </select>
              </div>

              {/* Tüketim Tipi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Tüketim Tipi
                </label>
                <select
                  value={consumptionType}
                  onChange={(e) => setConsumptionType(e.target.value as typeof consumptionType)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800"
                >
                  <option value="Normal">Normal Tüketim</option>
                  <option value="Hızlı Tüketim">Hızlı Tüketim</option>
                  <option value="Tedavi Başına">Tedavi Başına Kullanım</option>
                </select>
              </div>
            </div>
          </div>

          {/* KART 2: Stok & Fiyatlama */}
          <div className="rounded-2xl bg-neutral-surface p-6 border border-neutral-border shadow-xs">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-neutral-border">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-800 dark:bg-neutral-white dark:text-status-success-text">
                  <Coins className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-text-primary">
                    2. Stok & Fiyatlama
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Birim, mevcut stok, kritik eşik ve birim maliyet fiyatları
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-text-secondary">Hesaplanan Durum:</span>
                <span
                  className={cn(
                    "px-2.5 py-1 rounded-full text-xs font-semibold",
                    isCurrentStatusCritical
                      ? "bg-status-danger-bg text-status-danger-text border border-status-danger-border"
                      : "bg-status-success-bg text-status-success-text border border-event-green-border"
                  )}
                >
                  {isCurrentStatusCritical ? "Kritik Seviye" : "Normal Seviye"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Alış Birimi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Alış Birimi
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                >
                  <option value="Adet">Adet</option>
                  <option value="Kutu">Kutu</option>
                  <option value="Tüp">Tüp</option>
                  <option value="Set">Set</option>
                  <option value="Paket">Paket</option>
                  <option value="Şişe">Şişe</option>
                  <option value="Kavanoz">Kavanoz</option>
                </select>
              </div>

              {/* Mevcut Stok */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Mevcut Stok Miktarı <span className="text-status-danger-text">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm font-semibold tabular-nums text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                />
              </div>

              {/* Kritik Eşik */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Kritik Eşik Miktarı
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={minThreshold}
                  onChange={(e) => setMinThreshold(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm font-semibold tabular-nums text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                />
              </div>

              {/* Alış Para Birimi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Alış Para Birimi
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800"
                >
                  <option value="TRY">Türk Lirası (TRY)</option>
                  <option value="USD">Amerikan Doları (USD)</option>
                  <option value="EUR">Euro (EUR)</option>
                </select>
              </div>

              {/* Alış Fiyatı */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Alış Birim Fiyatı (KDV Dahil)
                </label>
                <div className="relative">
                  <input
                    {...amountInputProps}
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white pl-3.5 pr-8 text-sm tabular-nums text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-text-secondary">
                    ₺
                  </span>
                </div>
              </div>

              {/* KDV (%) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  KDV Oranı (%)
                </label>
                <select
                  value={taxRate}
                  onChange={(e) => setTaxRate(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800"
                >
                  <option value={0}>%0 (Muaf)</option>
                  <option value={1}>%1 (Özel)</option>
                  <option value={10}>%10 (Tıbbi Sarf)</option>
                  <option value={20}>%20 (Standart)</option>
                </select>
              </div>

              {/* Sarf Birimi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Sarf / Kullanım Birimi
                </label>
                <select
                  value={usageUnit}
                  onChange={(e) => setUsageUnit(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800"
                >
                  <option value="Adet">Adet</option>
                  <option value="gr">Gram (gr)</option>
                  <option value="ml">Mililitre (ml)</option>
                  <option value="Karpül">Karpül</option>
                  <option value="Doz">Doz</option>
                </select>
              </div>

              {/* Sarf Birim Fiyatı */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Sarf Birim Fiyatı
                </label>
                <input
                  {...amountInputProps}
                  value={usagePrice}
                  onChange={(e) => setUsagePrice(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm tabular-nums text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800"
                />
              </div>
            </div>
          </div>

          {/* KART 3: Tedarikçi & Depo */}
          <div className="rounded-2xl bg-neutral-surface p-6 border border-neutral-border shadow-xs">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-neutral-border">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-800 dark:bg-neutral-white dark:text-status-success-text">
                  <Warehouse className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-text-primary">
                    3. Tedarikçi & Depo Bilgileri
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Tedarikçi firma, depo konumu, son kullanma tarihi ve birim dönüşümleri
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-text-secondary bg-neutral-track px-2.5 py-1 rounded-lg">
                Depo & Lokasyon
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
              {/* Tedarikçi Firma */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Tedarikçi Firma
                </label>
                <input
                  type="text"
                  list="stok-firmalar"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder="Örn: Meda Dental Depo"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
                <datalist id="stok-firmalar">
                  {suppliers.map((f) => (
                    <option key={f.id} value={f.name} />
                  ))}
                </datalist>
              </div>

              {/* Raf / Dolap No */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Depo / Raf / Dolap No
                </label>
                <input
                  type="text"
                  value={shelfLocation}
                  onChange={(e) => setShelfLocation(e.target.value)}
                  placeholder="Örn: Dolap A-2 veya Raf 3"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* Son Kullanma Tarihi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Son Kullanma Tarihi
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                />
              </div>

              {/* Lot No */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Lot No
                </label>
                <input
                  type="text"
                  value={lotNo}
                  onChange={(e) => setLotNo(e.target.value)}
                  placeholder="Üretici parti numarası"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm tabular-nums text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* Alternatif Barkod */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Alternatif Barkod No
                </label>
                <input
                  type="text"
                  value={altBarcode}
                  onChange={(e) => setAltBarcode(e.target.value)}
                  placeholder="İkincil barkod"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm tabular-nums text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 dark:placeholder-text-placeholder"
                />
              </div>
            </div>

            {/* Birim Dönüşümleri Mini Tablosu */}
            <div className="rounded-xl border border-neutral-border bg-neutral-white p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-4 w-4 text-green-500 dark:text-status-success-text" />
                  <span className="text-xs font-bold text-text-primary">
                    Birim Dönüşümleri Tablosu
                  </span>
                </div>
                <span className="text-[11px] text-text-secondary">
                  Alış birimi ile klinik sarf birimi arasındaki çarpanlar
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {unitConversions.map((conv, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg bg-neutral-surface p-2.5 border border-neutral-border text-xs"
                  >
                    <div className="flex items-center gap-1.5 font-medium text-text-primary">
                      <span>1 {conv.purchaseUnit}</span>
                      <span className="text-text-secondary">=</span>
                      <span className="font-bold text-green-500 dark:text-status-success-text">{conv.multiplier} {conv.usageUnit}</span>
                    </div>
                    <span className="text-[10px] bg-neutral-track px-1.5 py-0.5 rounded text-text-secondary">
                      Çarpan: x{conv.multiplier}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Notlar & Özellikler */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary">
                Malzeme Özellikleri & Saklama Koşulları
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Örn: 2-8°C buzdolabında saklanmalıdır, doğrudan güneş ışığından koruyunuz..."
                className="w-full rounded-xl border border-neutral-border bg-neutral-white p-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
              />
            </div>
          </div>

          {/* Form Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-neutral-surface p-4 border border-neutral-border shadow-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetForm}
                className="flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-track hover:bg-neutral-border px-4 py-2.5 text-xs font-semibold text-text-primary transition-colors shadow-2xs cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 text-text-secondary" />
                Formu Temizle / Yeni Ürün
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    handleResetForm();
                    setActiveTab("liste");
                  }}
                  className="rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2.5 text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                >
                  Düzenlemeyi Kapat
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrintBarcode}
                className="flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-track hover:bg-neutral-border px-4 py-2.5 text-xs font-semibold text-text-primary transition-colors shadow-2xs cursor-pointer"
              >
                <Barcode className="h-4 w-4 text-text-secondary" />
                Etiket Yazdır
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-green-800 hover:bg-green-700 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors shadow-sm cursor-pointer dark:hover:bg-green-500"
              >
                <Check className="h-4 w-4" />
                {editingId ? "Stok Kartını Güncelle" : "Stok Kartını Kaydet"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: STOK LİSTESİ & HAREKETLER (Mevcut Envanter Tablosu)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === "liste" && (
        <>
          {/* 4 Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Toplam Çeşit */}
            <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
              <span className="text-xs font-medium text-text-secondary">Kayıtlı Malzeme Çeşidi</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums tracking-tight text-text-primary">
                  {items.length} Kalem
                </span>
                <span className="text-xs font-semibold text-green-500 bg-green-50 px-2 py-0.5 rounded-full dark:bg-neutral-soft dark:text-status-success-text">
                  Katalog
                </span>
              </div>
              <p className="mt-2 text-[11px] text-text-secondary">Tüm dental sarf & cerrahi</p>
            </div>

            {/* Kritik Stokta */}
            <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
              <span className="text-xs font-medium text-text-secondary">Kritik Eşikteki Malzemeler</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums tracking-tight text-status-danger-text">
                  {criticalItems.length} Ürün
                </span>
                <span className="text-xs font-semibold text-status-danger-text bg-status-danger-bg px-2 py-0.5 rounded-full">
                  Sipariş Gerekli
                </span>
              </div>
              <p className="mt-2 text-[11px] text-text-secondary">Eşik seviyesinin altındakiler</p>
            </div>

            {/* Normal Seviye */}
            <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
              <span className="text-xs font-medium text-text-secondary">Yeterli Stok Seviyesi</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums tracking-tight text-status-success-text">
                  {normalItems.length} Ürün
                </span>
                <span className="text-xs font-semibold text-status-success-text bg-status-success-bg px-2 py-0.5 rounded-full">
                  Normal
                </span>
              </div>
              <p className="mt-2 text-[11px] text-text-secondary">Tedavi için yeterli miktarda</p>
            </div>

            {/* Toplam Adet */}
            <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
              <span className="text-xs font-medium text-text-secondary">Toplam Envanter Adedi</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums tracking-tight text-green-800 dark:text-status-success-text">
                  {totalStockCount} Birim
                </span>
                <span className="text-xs font-semibold text-status-warning-text bg-status-warning-bg px-2 py-0.5 rounded-full">
                  Depoda
                </span>
              </div>
              <p className="mt-2 text-[11px] text-text-secondary">Klinik raf ve depolarında</p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-neutral-surface p-4 border border-neutral-border shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              {["Tümü", "Restoratif", "Anestezi", "Endodonti", "Sarf Malzeme", "Protez", "Cerrahi"].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={cn(
                      "rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                      selectedCategory === cat
                        ? "bg-green-800 text-white shadow-2xs"
                        : "bg-neutral-track text-text-secondary hover:bg-neutral-border hover:text-text-primary"
                    )}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Status filter */}
              <div className="flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-text-secondary" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  className="rounded-xl border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none focus:border-green-800"
                >
                  <option value="Tümü">Tüm Durumlar</option>
                  <option value="Kritik">Kritik Stoklar</option>
                  <option value="Normal">Normal Stoklar</option>
                </select>
              </div>

              {/* Search input */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
                <input
                  type="text"
                  placeholder="Malzeme, kod veya marka ara..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 w-48 sm:w-60 rounded-xl border border-neutral-border bg-neutral-white pl-8 pr-3 text-xs text-text-primary outline-none placeholder:text-text-secondary/60 focus:border-green-800 dark:placeholder-text-placeholder"
                />
              </div>

            </div>
          </div>

          {/* Stock Table */}
          <div className="rounded-2xl bg-neutral-surface border border-neutral-border overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-xs">
                <thead className="bg-neutral-track border-b border-neutral-border text-text-secondary font-semibold">
                  <tr>
                    <th className="py-3 px-4">Malzeme Adı & Kod</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Raf / Konum</th>
                    <th className="py-3 px-4">Tedarikçi Firma</th>
                    <th className="py-3 px-4 text-center">Stok & Hızlı Güncelle</th>
                    <th className="py-3 px-4 text-center">Kritik Eşik</th>
                    <th className="py-3 px-4 text-center">Durum</th>
                    <th className="py-3 px-4 text-center">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-border">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-text-secondary">
                        Filtrelere uygun malzeme bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-neutral-bg/70 transition-colors group cursor-default dark:hover:bg-neutral-bg/60"
                      >
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-text-primary text-sm">
                              {item.name}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              {item.barcode && (
                                <span className="text-[10px] text-text-secondary tabular-nums bg-neutral-white px-1.5 py-0.5 rounded border border-neutral-border">
                                  {item.barcode}
                                </span>
                              )}
                              {item.brand && (
                                <span className="text-[10px] text-text-secondary">
                                  {item.brand}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="rounded-lg bg-neutral-track px-2.5 py-1 text-[11px] font-semibold text-text-primary">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-text-secondary whitespace-nowrap font-medium">
                          {item.shelfLocation || "Belirtilmedi"}
                        </td>
                        <td className="py-3 px-4 text-text-secondary whitespace-nowrap">
                          {item.supplier || "Genel Tedarikçi"}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-2 bg-neutral-white px-2.5 py-1 rounded-xl border border-neutral-border">
                            <button
                              type="button"
                              onClick={(e) => handleQuickAdjustQuantity(item.id, -1, e)}
                              className="text-text-secondary hover:text-status-danger-text transition-colors cursor-pointer"
                              title="1 Azalt"
                            >
                              <MinusCircle className="h-4 w-4" />
                            </button>
                            <span className="tabular-nums font-bold text-sm text-text-primary min-w-[3rem] text-center">
                              {item.quantity} {item.unit}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleQuickAdjustQuantity(item.id, 1, e)}
                              className="text-text-secondary hover:text-status-success-text transition-colors cursor-pointer"
                              title="1 Artır"
                            >
                              <PlusCircle className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center tabular-nums text-text-secondary whitespace-nowrap">
                          {item.minThreshold} {item.unit}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={cn(
                              "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                              item.status === "Kritik"
                                ? "bg-status-danger-bg text-status-danger-text border border-status-danger-border"
                                : "bg-status-success-bg text-status-success-text border border-event-green-border"
                            )}
                          >
                            {item.status === "Kritik" ? "Kritik Eşik" : "Yeterli"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleLoadItemToForm(item)}
                              className="rounded-lg p-1.5 text-text-secondary hover:bg-neutral-soft hover:text-text-primary transition-colors cursor-pointer"
                              title="Stok Kartında Düzenle"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openStockOrderModal(item.name, item.quantity, item.unit)
                              }
                              className="rounded-lg p-1.5 text-text-secondary hover:bg-green-50 hover:text-status-success-text transition-colors cursor-pointer dark:hover:bg-neutral-soft"
                              title="Tedarikçiye Sipariş Ver"
                            >
                              <ShoppingCart className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setItemToDelete(item)}
                              className="rounded-lg p-1.5 text-text-secondary hover:bg-status-danger-bg hover:text-status-danger-text transition-colors cursor-pointer"
                              title="Stoktan Sil"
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
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-neutral-surface p-6 shadow-xl border border-neutral-border">
            <div className="flex items-center gap-3 text-status-danger-text mb-3">
              <div className="rounded-xl bg-status-danger-bg p-2.5">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary">
                  Malzeme Silinecek
                </h3>
                <p className="text-xs text-text-secondary">
                  Bu işlem malzemeyi klinik stok listesinden tamamen siler.
                </p>
              </div>
            </div>

            <div className="my-4 rounded-xl bg-neutral-white p-3.5 border border-neutral-border text-xs">
              <p className="font-semibold text-text-primary text-sm">
                {itemToDelete.name}
              </p>
              <p className="text-text-secondary mt-1">
                Kategori: {itemToDelete.category} • Konum: {itemToDelete.shelfLocation || "Belirtilmedi"}
              </p>
              <p className="tabular-nums font-bold mt-2 text-sm text-text-primary">
                Mevcut Miktar: {itemToDelete.quantity} {itemToDelete.unit}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="rounded-xl border border-neutral-border bg-neutral-track hover:bg-neutral-border px-4 py-2 text-xs font-semibold text-text-primary transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-status-danger-text hover:bg-status-danger-text px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer dark:hover:bg-status-danger-bg dark:text-neutral-bg"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
