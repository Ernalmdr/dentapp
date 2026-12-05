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
import { useModal } from "@/components/modals/ModalContext";
import { formatCurrency, cn } from "@/lib/utils";
import { amountInputProps, formatAmountInput, parseAmount } from "@/lib/amount";
import { stockStatus, type StockItem, type UnitConversion } from "@/lib/stock";
import { useStock } from "@/lib/stock-client";

export default function StokPage() {
  const { showToast, openStockOrderModal, openPrintPreview } = useModal();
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

  // Print Barcode / Label
  const handlePrintBarcode = () => {
    openPrintPreview({
      type: "patient_card",
      title: `Stok & Barkod Etiketi — ${barcode || "DNTS-001"}`,
      patientName: name || "Malzeme Adı",
      date: new Date().toLocaleDateString("tr-TR"),
      doctorName: supplier || "Klinik Deposu",
      total: `${quantity} ${unit}`,
      items: [
        {
          name: name,
          detail: `Barkod: ${barcode} • Kategori: ${category} • Konum: ${shelfLocation}`,
          price: `${purchasePrice} ₺`,
        },
      ],
      extraInfo: {
        "Stok Kodu / Barkod": barcode || "-",
        "Kategori": category || "-",
        "Marka": brand || "-",
        "Depo Konumu": shelfLocation || "-",
        "Mevcut Stok": `${quantity} ${unit}`,
        "Kritik Eşik": `${minThreshold} ${unit}`,
        "Birim Fiyat": `${purchasePrice} ₺ (KDV %${taxRate})`,
        "Son Kullanma": expiryDate || "Belirtilmedi",
        "Tedarikçi Firma": supplier || "-",
      },
    });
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
          { label: "Anasayfa", href: "/" },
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
                  className="flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-[#EEEBE4] hover:bg-[#E6E1D8] px-3.5 py-2.5 text-xs font-semibold text-[#1C211E] transition-colors shadow-2xs cursor-pointer dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:bg-[#1E3026]"
                >
                  <Barcode className="h-4 w-4 text-[#5F665F] dark:text-[#A2B5A8]" />
                  Barkod & Etiket Yazdır
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("liste")}
                  className="flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-[#FBFAF7] hover:bg-[#EEEBE4] px-3.5 py-2.5 text-xs font-semibold text-[#1C211E] transition-colors shadow-2xs cursor-pointer dark:bg-[#15221B] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:bg-[#1E3026]"
                >
                  <Boxes className="h-4 w-4 text-[#5F665F] dark:text-[#A2B5A8]" />
                  Stok Listesini Gör ({items.length})
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() =>
                    openStockOrderModal(
                      criticalItems.length > 0 ? criticalItems[0].name : "Toplu İkmal Siparişi",
                      criticalItems.length > 0 ? criticalItems[0].quantity : 0,
                      criticalItems.length > 0 ? criticalItems[0].unit : "Kutu"
                    )
                  }
                  className="flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-[#EEEBE4] hover:bg-[#E6E1D8] px-3.5 py-2.5 text-xs font-semibold text-[#1C211E] transition-colors shadow-2xs cursor-pointer dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:bg-[#1E3026]"
                >
                  <ShoppingCart className="h-4 w-4 text-[#5F665F] dark:text-[#A2B5A8]" />
                  Sipariş Oluştur
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleResetForm();
                    setActiveTab("stok-karti");
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-[#1F3327] hover:bg-[#2D3A32] px-4 py-2.5 text-xs font-semibold text-white transition-colors shadow-sm cursor-pointer dark:hover:bg-[#285A3B]"
                >
                  <Plus className="h-4 w-4" />
                  + Yeni Stok Kartı
                </button>
              </>
            )}
          </div>
        }
      />

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E1D8] pb-3 dark:border-[#243B2F]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("stok-karti")}
            className={cn(
              "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
              activeTab === "stok-karti"
                ? "bg-[#1F3327] text-white shadow-xs"
                : "bg-[#FBFAF7] text-[#5F665F] hover:bg-[#EEEBE4] hover:text-[#1C211E] border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F] dark:text-[#A2B5A8] dark:hover:bg-[#1E3026] dark:hover:text-[#ECF3EE]"
            )}
          >
            <Package className="h-4 w-4" />
            <span>Stok Kartı (Yeni / Düzenle)</span>
            {editingId && (
              <span className="rounded-full bg-[#E2EEDD] text-[#2C6A3B] text-[10px] px-2 py-0.5 font-bold dark:bg-[#163321] dark:text-[#76D28F]">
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
                ? "bg-[#1F3327] text-white shadow-xs"
                : "bg-[#FBFAF7] text-[#5F665F] hover:bg-[#EEEBE4] hover:text-[#1C211E] border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F] dark:text-[#A2B5A8] dark:hover:bg-[#1E3026] dark:hover:text-[#ECF3EE]"
            )}
          >
            <Boxes className="h-4 w-4" />
            <span>Stok Listesi & Hareketler</span>
            <span className="rounded-full bg-[#EEEBE4] text-[#1C211E] text-[10px] px-2 py-0.5 font-bold dark:bg-[#1A2C23] dark:text-[#ECF3EE]">
              {items.length}
            </span>
          </button>
        </div>

        {activeTab === "stok-karti" && editingId && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#5F665F] dark:text-[#A2B5A8]">
              Stok Kartı Düzenleniyor (ID: #{editingId.slice(-4)})
            </span>
            <button
              type="button"
              onClick={handleResetForm}
              className="text-xs font-semibold text-[#B3261E] hover:underline cursor-pointer dark:text-[#FF8A80]"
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
          <div className="rounded-2xl bg-[#FBFAF7] p-6 border border-[#E6E1D8] shadow-xs dark:bg-[#15221B] dark:border-[#243B2F]">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E6E1D8] dark:border-[#243B2F]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7EEE6] text-[#1F3327] dark:bg-[#1A2C23] dark:text-[#76D28F]">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#1C211E] dark:text-[#ECF3EE]">
                    1. Ürün / Malzeme Bilgileri
                  </h3>
                  <p className="text-xs text-[#5F665F] dark:text-[#A2B5A8]">
                    Malzeme adı, barkod, kategori ve marka tanımları
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#5F665F] bg-[#EEEBE4] px-2.5 py-1 rounded-lg dark:bg-[#1A2C23] dark:text-[#A2B5A8]">
                Malzeme & Barkod
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Malzeme Adı (Ad) */}
              <div className="lg:col-span-2 flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Malzeme / Ürün Adı <span className="text-[#B3261E] dark:text-[#FF8A80]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Örn: Aeratör Sterilizasyon Başlığı veya 3M Filtek Kompozit"
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B] dark:placeholder-[#5F665F]"
                />
              </div>

              {/* Barkod / Stok Kodu */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Stok Kodu / Barkod
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="DNTS-309"
                    className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white pl-3.5 pr-8 text-sm font-mono text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B] dark:placeholder-[#5F665F]"
                  />
                  <Barcode className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F665F] dark:text-[#A2B5A8]" />
                </div>
              </div>

              {/* Kategori */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as typeof category)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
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
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Üretici / Marka
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Örn: 3M ESPE, Septodont, W&H"
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B] dark:placeholder-[#5F665F]"
                />
              </div>

              {/* Takip Tipi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Takip Tipi
                </label>
                <select
                  value={trackingType}
                  onChange={(e) => setTrackingType(e.target.value as typeof trackingType)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
                >
                  <option value="Normal">Normal Adet Takibi</option>
                  <option value="Seri No Takibi">Seri No Takibi</option>
                  <option value="Parti / Lot Takibi">Parti / Lot Takibi</option>
                </select>
              </div>

              {/* Malzeme Tipi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Malzeme Tipi
                </label>
                <select
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value as typeof itemType)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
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
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Tüketim Tipi
                </label>
                <select
                  value={consumptionType}
                  onChange={(e) => setConsumptionType(e.target.value as typeof consumptionType)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
                >
                  <option value="Normal">Normal Tüketim</option>
                  <option value="Hızlı Tüketim">Hızlı Tüketim</option>
                  <option value="Tedavi Başına">Tedavi Başına Kullanım</option>
                </select>
              </div>
            </div>
          </div>

          {/* KART 2: Stok & Fiyatlama */}
          <div className="rounded-2xl bg-[#FBFAF7] p-6 border border-[#E6E1D8] shadow-xs dark:bg-[#15221B] dark:border-[#243B2F]">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E6E1D8] dark:border-[#243B2F]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7EEE6] text-[#1F3327] dark:bg-[#1A2C23] dark:text-[#76D28F]">
                  <Coins className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#1C211E] dark:text-[#ECF3EE]">
                    2. Stok & Fiyatlama
                  </h3>
                  <p className="text-xs text-[#5F665F] dark:text-[#A2B5A8]">
                    Birim, mevcut stok, kritik eşik ve birim maliyet fiyatları
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[#5F665F] dark:text-[#A2B5A8]">Hesaplanan Durum:</span>
                <span
                  className={cn(
                    "px-2.5 py-1 rounded-full text-xs font-semibold",
                    isCurrentStatusCritical
                      ? "bg-[#FBE9E7] text-[#B3261E] border border-[#F3D0CC] dark:bg-[#3D1A1A] dark:text-[#FF8A80] dark:border-[#5C2424]"
                      : "bg-[#E2EEDD] text-[#2C6A3B] border border-[#C5D6C0] dark:bg-[#163321] dark:text-[#76D28F] dark:border-[#285A3B]"
                  )}
                >
                  {isCurrentStatusCritical ? "Kritik Seviye" : "Normal Seviye"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Alış Birimi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Alış Birimi
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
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
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Mevcut Stok Miktarı <span className="text-[#B3261E] dark:text-[#FF8A80]">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm font-semibold font-mono text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
                />
              </div>

              {/* Kritik Eşik */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Kritik Eşik Miktarı
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={minThreshold}
                  onChange={(e) => setMinThreshold(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm font-semibold font-mono text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
                />
              </div>

              {/* Alış Para Birimi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Alış Para Birimi
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
                >
                  <option value="TRY">Türk Lirası (TRY)</option>
                  <option value="USD">Amerikan Doları (USD)</option>
                  <option value="EUR">Euro (EUR)</option>
                </select>
              </div>

              {/* Alış Fiyatı */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Alış Birim Fiyatı (KDV Dahil)
                </label>
                <div className="relative">
                  <input
                    {...amountInputProps}
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white pl-3.5 pr-8 text-sm font-mono text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#5F665F] dark:text-[#A2B5A8]">
                    ₺
                  </span>
                </div>
              </div>

              {/* KDV (%) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F]">
                  KDV Oranı (%)
                </label>
                <select
                  value={taxRate}
                  onChange={(e) => setTaxRate(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
                >
                  <option value={0}>%0 (Muaf)</option>
                  <option value={1}>%1 (Özel)</option>
                  <option value={10}>%10 (Tıbbi Sarf)</option>
                  <option value={20}>%20 (Standart)</option>
                </select>
              </div>

              {/* Sarf Birimi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Sarf / Kullanım Birimi
                </label>
                <select
                  value={usageUnit}
                  onChange={(e) => setUsageUnit(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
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
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Sarf Birim Fiyatı
                </label>
                <input
                  {...amountInputProps}
                  value={usagePrice}
                  onChange={(e) => setUsagePrice(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm font-mono text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
                />
              </div>
            </div>
          </div>

          {/* KART 3: Tedarikçi & Depo */}
          <div className="rounded-2xl bg-[#FBFAF7] p-6 border border-[#E6E1D8] shadow-xs dark:bg-[#15221B] dark:border-[#243B2F]">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E6E1D8] dark:border-[#243B2F]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7EEE6] text-[#1F3327] dark:bg-[#1A2C23] dark:text-[#76D28F]">
                  <Warehouse className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#1C211E] dark:text-[#ECF3EE]">
                    3. Tedarikçi & Depo Bilgileri
                  </h3>
                  <p className="text-xs text-[#5F665F] dark:text-[#A2B5A8]">
                    Tedarikçi firma, depo konumu, son kullanma tarihi ve birim dönüşümleri
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#5F665F] bg-[#EEEBE4] px-2.5 py-1 rounded-lg dark:bg-[#1A2C23] dark:text-[#A2B5A8]">
                Depo & Lokasyon
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
              {/* Tedarikçi Firma */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Tedarikçi Firma
                </label>
                <input
                  type="text"
                  list="stok-firmalar"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder="Örn: Meda Dental Depo"
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B] dark:placeholder-[#5F665F]"
                />
                <datalist id="stok-firmalar">
                  {suppliers.map((f) => (
                    <option key={f.id} value={f.name} />
                  ))}
                </datalist>
              </div>

              {/* Raf / Dolap No */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Depo / Raf / Dolap No
                </label>
                <input
                  type="text"
                  value={shelfLocation}
                  onChange={(e) => setShelfLocation(e.target.value)}
                  placeholder="Örn: Dolap A-2 veya Raf 3"
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B] dark:placeholder-[#5F665F]"
                />
              </div>

              {/* Son Kullanma Tarihi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Son Kullanma Tarihi
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B]"
                />
              </div>

              {/* Alternatif Barkod */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                  Alternatif Barkod No
                </label>
                <input
                  type="text"
                  value={altBarcode}
                  onChange={(e) => setAltBarcode(e.target.value)}
                  placeholder="İkincil barkod"
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm font-mono text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B] dark:placeholder-[#5F665F]"
                />
              </div>
            </div>

            {/* Birim Dönüşümleri Mini Tablosu */}
            <div className="rounded-xl border border-[#E6E1D8] bg-white p-4 mb-4 dark:bg-[#1A2C23] dark:border-[#243B2F]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-4 w-4 text-[#2F5A3D] dark:text-[#76D28F]" />
                  <span className="text-xs font-bold text-[#1C211E] dark:text-[#ECF3EE]">
                    Birim Dönüşümleri Tablosu
                  </span>
                </div>
                <span className="text-[11px] text-[#5F665F] dark:text-[#A2B5A8]">
                  Alış birimi ile klinik sarf birimi arasındaki çarpanlar
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {unitConversions.map((conv, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg bg-[#FBFAF7] p-2.5 border border-[#E6E1D8] text-xs dark:bg-[#15221B] dark:border-[#243B2F]"
                  >
                    <div className="flex items-center gap-1.5 font-medium text-[#1C211E] dark:text-[#ECF3EE]">
                      <span>1 {conv.purchaseUnit}</span>
                      <span className="text-[#5F665F] dark:text-[#A2B5A8]">=</span>
                      <span className="font-bold text-[#2F5A3D] dark:text-[#76D28F]">{conv.multiplier} {conv.usageUnit}</span>
                    </div>
                    <span className="text-[10px] bg-[#EEEBE4] px-1.5 py-0.5 rounded text-[#5F665F] dark:bg-[#1A2C23] dark:text-[#A2B5A8]">
                      Çarpan: x{conv.multiplier}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Notlar & Özellikler */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]">
                Malzeme Özellikleri & Saklama Koşulları
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Örn: 2-8°C buzdolabında saklanmalıdır, doğrudan güneş ışığından koruyunuz..."
                className="w-full rounded-xl border border-[#E6E1D8] bg-white p-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:border-[#285A3B] dark:placeholder-[#5F665F]"
              />
            </div>
          </div>

          {/* Form Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#FBFAF7] p-4 border border-[#E6E1D8] shadow-xs dark:bg-[#15221B] dark:border-[#243B2F]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetForm}
                className="flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-[#EEEBE4] hover:bg-[#E6E1D8] px-4 py-2.5 text-xs font-semibold text-[#1C211E] transition-colors shadow-2xs cursor-pointer dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:bg-[#1E3026]"
              >
                <RotateCcw className="h-4 w-4 text-[#5F665F] dark:text-[#A2B5A8]" />
                Formu Temizle / Yeni Ürün
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    handleResetForm();
                    setActiveTab("liste");
                  }}
                  className="rounded-xl border border-[#E6E1D8] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#5F665F] hover:text-[#1C211E] transition-colors cursor-pointer dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#A2B5A8] dark:hover:text-[#ECF3EE]"
                >
                  Düzenlemeyi Kapat
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrintBarcode}
                className="flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-[#EEEBE4] hover:bg-[#E6E1D8] px-4 py-2.5 text-xs font-semibold text-[#1C211E] transition-colors shadow-2xs cursor-pointer dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:bg-[#1E3026]"
              >
                <Barcode className="h-4 w-4 text-[#5F665F] dark:text-[#A2B5A8]" />
                Etiket Yazdır
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-[#1F3327] hover:bg-[#2D3A32] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors shadow-sm cursor-pointer dark:hover:bg-[#285A3B]"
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
            <div className="rounded-2xl bg-[#FBFAF7] p-5 shadow-xs border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F]">
              <span className="text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">Kayıtlı Malzeme Çeşidi</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono tracking-tight text-[#1C211E] dark:text-[#ECF3EE]">
                  {items.length} Kalem
                </span>
                <span className="text-xs font-semibold text-[#2F5A3D] bg-[#E7EEE6] px-2 py-0.5 rounded-full dark:bg-[#163321] dark:text-[#76D28F]">
                  Katalog
                </span>
              </div>
              <p className="mt-2 text-[11px] text-[#5F665F] dark:text-[#A2B5A8]">Tüm dental sarf & cerrahi</p>
            </div>

            {/* Kritik Stokta */}
            <div className="rounded-2xl bg-[#FBFAF7] p-5 shadow-xs border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F]">
              <span className="text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">Kritik Eşikteki Malzemeler</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono tracking-tight text-[#B3261E] dark:text-[#FF8A80]">
                  {criticalItems.length} Ürün
                </span>
                <span className="text-xs font-semibold text-[#B3261E] bg-[#FBE9E7] px-2 py-0.5 rounded-full dark:bg-[#3D1A1A] dark:text-[#FF8A80]">
                  Sipariş Gerekli
                </span>
              </div>
              <p className="mt-2 text-[11px] text-[#5F665F] dark:text-[#A2B5A8]">Eşik seviyesinin altındakiler</p>
            </div>

            {/* Normal Seviye */}
            <div className="rounded-2xl bg-[#FBFAF7] p-5 shadow-xs border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F]">
              <span className="text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">Yeterli Stok Seviyesi</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono tracking-tight text-[#2C6A3B] dark:text-[#76D28F]">
                  {normalItems.length} Ürün
                </span>
                <span className="text-xs font-semibold text-[#2C6A3B] bg-[#E2EEDD] px-2 py-0.5 rounded-full dark:bg-[#163321] dark:text-[#76D28F]">
                  Normal
                </span>
              </div>
              <p className="mt-2 text-[11px] text-[#5F665F] dark:text-[#A2B5A8]">Tedavi için yeterli miktarda</p>
            </div>

            {/* Toplam Adet */}
            <div className="rounded-2xl bg-[#FBFAF7] p-5 shadow-xs border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F]">
              <span className="text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">Toplam Envanter Adedi</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono tracking-tight text-[#1F3327] dark:text-[#76D28F]">
                  {totalStockCount} Birim
                </span>
                <span className="text-xs font-semibold text-[#7A5320] bg-[#F3EADB] px-2 py-0.5 rounded-full dark:bg-[#2C2415] dark:text-[#E8BA73]">
                  Depoda
                </span>
              </div>
              <p className="mt-2 text-[11px] text-[#5F665F] dark:text-[#A2B5A8]">Klinik raf ve depolarında</p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#FBFAF7] p-4 border border-[#E6E1D8] shadow-xs dark:bg-[#15221B] dark:border-[#243B2F]">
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
                        ? "bg-[#1F3327] text-white shadow-2xs"
                        : "bg-[#EEEBE4] text-[#5F665F] hover:bg-[#E6E1D8] hover:text-[#1C211E] dark:bg-[#1A2C23] dark:text-[#A2B5A8] dark:hover:bg-[#1E3026] dark:hover:text-[#ECF3EE]"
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
                <Filter className="h-3.5 w-3.5 text-[#5F665F] dark:text-[#A2B5A8]" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  className="rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs text-[#1C211E] outline-none focus:border-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                >
                  <option value="Tümü">Tüm Durumlar</option>
                  <option value="Kritik">Kritik Stoklar</option>
                  <option value="Normal">Normal Stoklar</option>
                </select>
              </div>

              {/* Search input */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5F665F] dark:text-[#A2B5A8]" />
                <input
                  type="text"
                  placeholder="Malzeme, kod veya marka ara..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 w-48 sm:w-60 rounded-xl border border-[#E6E1D8] bg-white pl-8 pr-3 text-xs text-[#1C211E] outline-none placeholder:text-[#5F665F]/60 focus:border-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:placeholder-[#5F665F]"
                />
              </div>

            </div>
          </div>

          {/* Stock Table */}
          <div className="rounded-2xl bg-[#FBFAF7] border border-[#E6E1D8] overflow-hidden shadow-xs dark:bg-[#15221B] dark:border-[#243B2F]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-xs">
                <thead className="bg-[#EEEBE4] border-b border-[#E6E1D8] text-[#5F665F] font-semibold dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#A2B5A8]">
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
                <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#243B2F]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-[#5F665F] dark:text-[#A2B5A8]">
                        Filtrelere uygun malzeme bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#F3F0EA]/70 transition-colors group cursor-default dark:hover:bg-[#1A2C23]/60"
                      >
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-[#1C211E] text-sm dark:text-[#ECF3EE]">
                              {item.name}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              {item.barcode && (
                                <span className="text-[10px] text-[#5F665F] font-mono bg-white px-1.5 py-0.5 rounded border border-[#E6E1D8] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#A2B5A8]">
                                  {item.barcode}
                                </span>
                              )}
                              {item.brand && (
                                <span className="text-[10px] text-[#5F665F] dark:text-[#A2B5A8]">
                                  {item.brand}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="rounded-lg bg-[#EEEBE4] px-2.5 py-1 text-[11px] font-semibold text-[#1C211E] dark:bg-[#1A2C23] dark:text-[#ECF3EE]">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#5F665F] whitespace-nowrap font-medium dark:text-[#A2B5A8]">
                          {item.shelfLocation || "Belirtilmedi"}
                        </td>
                        <td className="py-3 px-4 text-[#5F665F] whitespace-nowrap dark:text-[#A2B5A8]">
                          {item.supplier || "Genel Tedarikçi"}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-2 bg-white px-2.5 py-1 rounded-xl border border-[#E6E1D8] dark:bg-[#1A2C23] dark:border-[#243B2F]">
                            <button
                              type="button"
                              onClick={(e) => handleQuickAdjustQuantity(item.id, -1, e)}
                              className="text-[#5F665F] hover:text-[#B3261E] transition-colors cursor-pointer dark:text-[#A2B5A8] dark:hover:text-[#FF8A80]"
                              title="1 Azalt"
                            >
                              <MinusCircle className="h-4 w-4" />
                            </button>
                            <span className="font-mono font-bold text-sm text-[#1C211E] min-w-[3rem] text-center dark:text-[#ECF3EE]">
                              {item.quantity} {item.unit}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleQuickAdjustQuantity(item.id, 1, e)}
                              className="text-[#5F665F] hover:text-[#2C6A3B] transition-colors cursor-pointer dark:text-[#A2B5A8] dark:hover:text-[#76D28F]"
                              title="1 Artır"
                            >
                              <PlusCircle className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-[#5F665F] whitespace-nowrap dark:text-[#A2B5A8]">
                          {item.minThreshold} {item.unit}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={cn(
                              "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                              item.status === "Kritik"
                                ? "bg-[#FBE9E7] text-[#B3261E] border border-[#F3D0CC] dark:bg-[#3D1A1A] dark:text-[#FF8A80] dark:border-[#5C2424]"
                                : "bg-[#E2EEDD] text-[#2C6A3B] border border-[#C5D6C0] dark:bg-[#163321] dark:text-[#76D28F] dark:border-[#285A3B]"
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
                              className="rounded-lg p-1.5 text-[#5F665F] hover:bg-[#EEEBE4] hover:text-[#1C211E] transition-colors cursor-pointer dark:text-[#A2B5A8] dark:hover:bg-[#1E3026] dark:hover:text-[#ECF3EE]"
                              title="Stok Kartında Düzenle"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openStockOrderModal(item.name, item.quantity, item.unit)
                              }
                              className="rounded-lg p-1.5 text-[#5F665F] hover:bg-[#E7EEE6] hover:text-[#2C6A3B] transition-colors cursor-pointer dark:text-[#A2B5A8] dark:hover:bg-[#1E3026] dark:hover:text-[#76D28F]"
                              title="Tedarikçiye Sipariş Ver"
                            >
                              <ShoppingCart className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setItemToDelete(item)}
                              className="rounded-lg p-1.5 text-[#5F665F] hover:bg-[#FBE9E7] hover:text-[#B3261E] transition-colors cursor-pointer dark:text-[#A2B5A8] dark:hover:bg-[#3D1A1A] dark:hover:text-[#FF8A80]"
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
          <div className="w-full max-w-md rounded-2xl bg-[#FBFAF7] p-6 shadow-xl border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F]">
            <div className="flex items-center gap-3 text-[#B3261E] mb-3 dark:text-[#FF8A80]">
              <div className="rounded-xl bg-[#FBE9E7] p-2.5 dark:bg-[#3D1A1A]">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1C211E] dark:text-[#ECF3EE]">
                  Malzeme Silinecek
                </h3>
                <p className="text-xs text-[#5F665F] dark:text-[#A2B5A8]">
                  Bu işlem malzemeyi klinik stok listesinden tamamen siler.
                </p>
              </div>
            </div>

            <div className="my-4 rounded-xl bg-white p-3.5 border border-[#E6E1D8] text-xs dark:bg-[#1A2C23] dark:border-[#243B2F]">
              <p className="font-semibold text-[#1C211E] text-sm dark:text-[#ECF3EE]">
                {itemToDelete.name}
              </p>
              <p className="text-[#5F665F] mt-1 dark:text-[#A2B5A8]">
                Kategori: {itemToDelete.category} • Konum: {itemToDelete.shelfLocation || "Belirtilmedi"}
              </p>
              <p className="font-mono font-bold mt-2 text-sm text-[#1C211E] dark:text-[#ECF3EE]">
                Mevcut Miktar: {itemToDelete.quantity} {itemToDelete.unit}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="rounded-xl border border-[#E6E1D8] bg-[#EEEBE4] hover:bg-[#E6E1D8] px-4 py-2 text-xs font-semibold text-[#1C211E] transition-colors cursor-pointer dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:bg-[#1E3026]"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-[#B3261E] hover:bg-[#9B1C1C] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer dark:bg-[#D32F2F] dark:hover:bg-[#B71C1C]"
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
