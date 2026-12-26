"use client";

import React, { useState } from "react";
import BannerHeader from "@/components/layout/BannerHeader";
import OverduePaymentsCard from "@/components/finance/OverduePaymentsCard";
import {
  CreditCard,
  Receipt,
      Plus,
  Printer,
    Filter,
  Pencil,
  Trash2,
    RotateCcw,
    Phone,
        FileText,
      Search,
  Wallet,
  Check,
    } from "lucide-react";
import { formatCurrency, cn } from "@/lib/utils";
import { CashDayDocument } from "@/components/documents/CashDayDocument";
import { useModal } from "@/components/modals/ModalContext";
import { amountInputProps, formatAmountInput, parseAmount } from "@/lib/amount";
import { toTrDate } from "@/lib/account-client";
import { toDayAndTime } from "@/lib/calendar-week";
import type { Expense, ExpenseStatus, FinanceMovement, PaymentMethod, Supplier } from "@/lib/finance";
import { useFinance } from "@/lib/finance-client";
import { useHydrated } from "@/lib/use-local-storage";
import { useAuth } from "@/lib/auth-context";
import EmptyState from "@/components/ui/EmptyState";
import LoadState from "@/components/ui/LoadState";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { whenLoaded } from "@/lib/use-resource";

/** A Hareketler table row: a movement from the API in the page's display format. */
interface Transaction {
  id: string;
  patientName: string;
  type: "Gelir" | "Gider";
  category: string;
  method: PaymentMethod;
  amount: number;
  date: string;
  dentist: string;
  invoiceNo?: string;
}

const toRow = (m: FinanceMovement): Transaction => ({
  id: m.id,
  patientName: m.party,
  type: m.type,
  category: m.category,
  method: m.method,
  amount: m.amount,
  date: toTrDate(m.date),
  dentist: m.by,
  invoiceNo: m.invoiceNo,
});

/** Money in; a refund is listed under Gelir but went out. */
const isIncome = (t: Transaction) => t.type === "Gelir" && t.amount >= 0;

const clinicToday = () => toDayAndTime(new Date()).date;

export default function FinansPage() {
  const { user } = useAuth();
  const { showToast, openPrintPreview, openPrintDocument, confirm } = useModal();
  const [activeTab, setActiveTab] = useState<"gider-karti" | "hareketler">("gider-karti");
  const { expenses, overview, suppliers, status: loadStatus, saveExpense, deleteExpense } = useFinance();
  const transactions = overview.movements.map(toRow);

  // Tab 2 Filters
  const [filterMethod, setFilterMethod] = useState("Tümü");
  const [filterType, setFilterType] = useState("Tümü");
  const [search, setSearch] = useState("");

  // Edit / Active State for Gider Kartı Form
  const [editingId, setEditingId] = useState<string | null>(null);

  // 1. Hesap Bilgileri Form States
  const [companyName, setCompanyName] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [expenseType, setExpenseType] = useState("Laboratuvar & Protez");
  // Empty means "today"; read only after hydration because the page is prerendered.
  const [expenseDateInput, setExpenseDate] = useState("");
  const hydrated = useHydrated();
  const expenseDate = expenseDateInput || (hydrated ? clinicToday() : "");
  const [amount, setAmount] = useState<string>("");
  const [taxRate, setTaxRate] = useState<number>(20);
  const [accountType, setAccountType] = useState("Cari Hesap");
  const [currency, setCurrency] = useState("TRY");
  const [taxOffice, setTaxOffice] = useState("");
  const [taxNumber, setTaxNumber] = useState("");

  // 2. İletişim Bilgileri Form States
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [landlinePhone, setLandlinePhone] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [address, setAddress] = useState("");

  // 3. Diğer Bilgiler Form States
  const [workingConditions, setWorkingConditions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"Kredi Kartı" | "Nakit" | "Havale/EFT">("Havale/EFT");
  const [status, setStatus] = useState<ExpenseStatus>("Ödendi");
  const [salesRep, setSalesRep] = useState("");
  const [salesRepPhone, setSalesRepPhone] = useState("");
  const [salesRepEmail, setSalesRepEmail] = useState("");
  const [technician, setTechnician] = useState("");
  const [technicianPhone, setTechnicianPhone] = useState("");
  const [technicianEmail, setTechnicianEmail] = useState("");
  const [notes, setNotes] = useState("");




  // Reset Form to Blank (or new)
  const handleResetForm = () => {
    setEditingId(null);
    setCompanyName("");
    setInvoiceNo("");
    setExpenseType("Laboratuvar & Protez");
    setExpenseDate("");
    setAmount("");
    setTaxRate(20);
    setAccountType("Cari Hesap");
    setCurrency("TRY");
    setTaxOffice("");
    setTaxNumber("");
    setContactPerson("");
    setPhone("");
    setLandlinePhone("");
    setEmail("");
    setCountry("");
    setCity("");
    setDistrict("");
    setPostalCode("");
    setAddress("");
    setWorkingConditions("");
    setPaymentMethod("Havale/EFT");
    setStatus("Ödendi");
    setSalesRep("");
    setSalesRepPhone("");
    setSalesRepEmail("");
    setTechnician("");
    setTechnicianPhone("");
    setTechnicianEmail("");
    setNotes("");
  };

  /** Fills the firm fields from a known firm, so picking one from the list completes the card. */
  const fillSupplier = (f: Partial<Supplier>) => {
    setTaxOffice(f.taxOffice ?? "");
    setTaxNumber(f.taxNumber ?? "");
    setContactPerson(f.contactPerson ?? "");
    setPhone(f.phone ?? "");
    setLandlinePhone(f.landlinePhone ?? "");
    setEmail(f.email ?? "");
    setCountry(f.country ?? "");
    setCity(f.city ?? "");
    setDistrict(f.district ?? "");
    setPostalCode(f.postalCode ?? "");
    setAddress(f.address ?? "");
    setWorkingConditions(f.workingConditions ?? "");
    setSalesRep(f.salesRep ?? "");
    setSalesRepPhone(f.salesRepPhone ?? "");
    setSalesRepEmail(f.salesRepEmail ?? "");
    setTechnician(f.technician ?? "");
    setTechnicianPhone(f.technicianPhone ?? "");
    setTechnicianEmail(f.technicianEmail ?? "");
  };

  // Load an existing expense into the Gider Kartı Form
  const handleLoadTransactionToForm = (t: Transaction) => {
    const x: Expense | undefined = expenses.find((item) => item.id === t.id);
    if (!x) return;
    setEditingId(x.id);
    setCompanyName(x.supplier.name);
    fillSupplier(x.supplier);
    setInvoiceNo(x.invoiceNo ?? "");
    setExpenseType(x.category);
    setExpenseDate(x.expenseDate);
    setAmount(formatAmountInput(x.amount));
    setTaxRate(x.vatPercent);
    setAccountType(x.accountType ?? "Cari Hesap");
    setCurrency(x.currency);
    setPaymentMethod(x.method);
    setStatus(x.status);
    setNotes(x.notes ?? "");

    setActiveTab("gider-karti");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Submit / Save Gider Kartı Form
  const handleSaveGiderKarti = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseAmount(amount) ?? NaN;
    if (!companyName.trim()) {
      showToast("Lütfen firma adını giriniz.", "warning");
      return;
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      showToast("Lütfen geçerli bir tutar giriniz.", "warning");
      return;
    }

    try {
      const saved = await saveExpense(editingId, {
        supplier: {
          name: companyName.trim(),
          taxOffice,
          taxNumber,
          contactPerson,
          phone,
          landlinePhone,
          email,
          country,
          city,
          district,
          postalCode,
          address,
          workingConditions,
          salesRep,
          salesRepPhone,
          salesRepEmail,
          technician,
          technicianPhone,
          technicianEmail,
        },
        category: expenseType,
        invoiceNo,
        expenseDate,
        amount: numAmount,
        vatPercent: taxRate,
        accountType,
        currency,
        method: paymentMethod,
        status,
        notes,
      });
      showToast(
        editingId
          ? `Gider kartı güncellendi: ${formatCurrency(numAmount)} ₺`
          : `Yeni gider kartı kaydedildi: ${formatCurrency(numAmount)} ₺`,
        "success",
      );
      setEditingId(saved.id);
      // Fields left blank kept the firm's stored details; show them.
      fillSupplier(saved.supplier);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gider kaydedilemedi.", "error");
    }
  };

  // Print Gider Kartı
  const handlePrintGiderKarti = () => {
    const numAmount = parseAmount(amount) ?? 0;
    if (!companyName.trim() || numAmount <= 0) {
      showToast("Yazdırmak için firma adını ve tutarı girin.", "info");
      return;
    }
    openPrintPreview({
      type: "invoice",
      title: invoiceNo ? `Gider Kartı — ${invoiceNo}` : "Gider Kartı",
      patientName: companyName.trim(),
      date: expenseDate ? toTrDate(expenseDate) : "",
      doctorName: user.name,
      total: numAmount,
      items: [
        {
          name: expenseType,
          detail: `KDV Oranı: %${taxRate} • Ödeme: ${paymentMethod} • Durum: ${status}`,
          price: `${formatCurrency(numAmount)} ₺`,
        },
      ],
      extraInfo: {
        "Fatura No": invoiceNo || "-",
        "Masraf Türü": expenseType || "-",
        "Vergi Bilgisi": `${taxOffice || "-"} / ${taxNumber || "-"}`,
        "Yetkili Kişi": `${contactPerson || "-"} (${phone || "-"})`,
        "E-posta": email || "-",
        "Ödeme Şekli": paymentMethod,
        "İşlem Durumu": status,
        "Vade / Koşul": workingConditions || "-",
        "Açık Adres": address || "-",
        "Açıklama": notes || "-",
      },
    });
  };

  const handlePrintSummary = () => openPrintDocument({ title: "Kasa / Gün Sonu Özeti", content: <CashDayDocument /> });

  const handleDelete = async (target: Transaction) => {
    const ok = await confirm({
      title: "Gider Silinsin mi?",
      record: { name: target.patientName, detail: `${target.date}, ${formatCurrency(target.amount)} ₺` },
      description: "Gider kaydı kalıcı olarak silinir ve raporlardan çıkar.",
      irreversible: true,
      confirmLabel: "Gideri Sil",
    });
    if (!ok) return;
    try {
      await deleteExpense(target.id);
      if (editingId === target.id) handleResetForm();
      showToast(`${formatCurrency(target.amount)} ₺ tutarındaki gider silindi.`, "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Kayıt silinemedi.", "error");
    }
  };

  // Calculations for Tab 2
  const filtered = transactions.filter((t) => {
    if (filterMethod !== "Tümü" && t.method !== filterMethod) return false;
    if (filterType !== "Tümü" && t.type !== filterType) return false;
    if (
      search.trim() &&
      !t.patientName.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR")) &&
      !t.category.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))
    )
      return false;
    return true;
  });

  // Server totals: all patient payments, and only paid expenses (Bekliyor and İptal are not cash out).
  const totalGelir = overview.income;
  const totalGider = overview.expense;
  const netKasa = totalGelir - totalGider;

  return (
    <div className="flex flex-col gap-6">
      {/* Banner */}
      <BannerHeader
        title={activeTab === "gider-karti" ? "Gider Kartı" : "Finans & Kasa Yönetimi"}
        description={
          activeTab === "gider-karti"
            ? "Klinik gider bilgilerini kaydedin ve yönetin."
            : "Klinik gelirleri, giderleri, tahsilat makbuzları, kasa hareketleri ve gün sonu raporlama."
        }
        breadcrumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: activeTab === "gider-karti" ? "Gider Kartı" : "Gider Hareketleri & Rapor" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {activeTab === "hareketler" && (
              <>
                <button
                  type="button"
                  onClick={handlePrintSummary}
                  className="flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-track hover:bg-neutral-border px-3.5 py-2.5 text-xs font-semibold text-text-primary transition-colors shadow-2xs cursor-pointer"
                >
                  <Printer className="h-4 w-4 text-text-secondary" />
                  Kasa Raporu Yazdır
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleResetForm();
                    setActiveTab("gider-karti");
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-green-800 hover:bg-green-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors shadow-sm cursor-pointer dark:hover:bg-green-500"
                >
                  <Plus className="h-4 w-4" />
                  Yeni Gider Kartı
                </button>
              </>
            )}
          </div>
        }
      />

      <OverduePaymentsCard />

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-border pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("gider-karti")}
            className={cn(
              "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
              activeTab === "gider-karti"
                ? "bg-green-800 text-white shadow-xs"
                : "bg-neutral-surface text-text-secondary hover:bg-neutral-soft hover:text-text-primary border border-neutral-border"
            )}
          >
            <CreditCard className="h-4 w-4" />
            <span>Gider Kartı (Yeni / Düzenle)</span>
            {editingId && (
              <span className="rounded-full bg-status-success-bg text-status-success-text text-[10px] px-2 py-0.5 font-bold">
                Düzenleniyor
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("hareketler")}
            className={cn(
              "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
              activeTab === "hareketler"
                ? "bg-green-800 text-white shadow-xs"
                : "bg-neutral-surface text-text-secondary hover:bg-neutral-soft hover:text-text-primary border border-neutral-border"
            )}
          >
            <Receipt className="h-4 w-4" />
            <span>Gider Hareketleri & Rapor</span>
            <span className="rounded-full bg-neutral-track text-text-primary text-[10px] px-2 py-0.5 font-bold">
              {whenLoaded(loadStatus, transactions.length)}
            </span>
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: GİDER KARTI (Figma node 7:5147 - 3 Kartlık Form)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === "gider-karti" && (
        <form onSubmit={handleSaveGiderKarti} className="flex flex-col gap-6">
          {/* KART 1: Hesap Bilgileri */}
          <div className="rounded-2xl bg-neutral-surface p-6 border border-neutral-border shadow-xs">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-neutral-border">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-800 dark:bg-neutral-white dark:text-status-success-text">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-text-primary">
                    1. Hesap Bilgileri
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Firma, fatura ve gider maliyet tanımları
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-text-secondary bg-neutral-track px-2.5 py-1 rounded-lg">
                Firma & Vergi
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Firma Adı (Ad) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Firma / Tedarikçi Adı <span className="text-status-danger-text">*</span>
                </label>
                <input
                  type="text"
                  required
                  list="finans-firmalar"
                  value={companyName}
                  onChange={(e) => {
                    const byName = (name: string) => suppliers.find((f) => f.name === name);
                    const picked = byName(e.target.value);
                    // Leaving a known firm clears its details, so they are not saved under another name.
                    if (picked || byName(companyName)) fillSupplier(picked ?? {});
                    setCompanyName(e.target.value);
                  }}
                  placeholder="Örn: DentLab Protez Ltd."
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
                <datalist id="finans-firmalar">
                  {suppliers.map((f) => (
                    <option key={f.id} value={f.name} />
                  ))}
                </datalist>
              </div>

              {/* Fatura No (Hesap No) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Fatura No / Belge No
                </label>
                <input
                  type="text"
                  value={invoiceNo}
                  onChange={(e) => setInvoiceNo(e.target.value)}
                  placeholder="Örn: FT-2026-0842"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* Masraf Türü (Hesap Tipi) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Masraf Türü
                </label>
                <select
                  value={expenseType}
                  onChange={(e) => setExpenseType(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                >
                  <option value="Laboratuvar & Protez">Laboratuvar & Protez</option>
                  <option value="Anestezi & İğne Uçları">Anestezi & İğne Uçları</option>
                  <option value="Zirkonyum Laboratuvar Faturası">Zirkonyum Laboratuvar Faturası</option>
                  <option value="Tıbbi Sarf Malzeme">Tıbbi Sarf Malzeme</option>
                  <option value="Cihaz & Ekipman Bakımı">Cihaz & Ekipman Bakımı</option>
                  <option value="Gayrimenkul Kirası">Gayrimenkul Kirası & Aidat</option>
                  <option value="Elektrik, Su & Doğalgaz">Elektrik, Su & Doğalgaz</option>
                  <option value="Personel & Maaş">Personel & Maaş</option>
                  <option value="Klinik Genel Gideri">Klinik Genel Gideri</option>
                  <option value="Yazılım & Lisans">Yazılım & Lisans</option>
                  <option value="Diğer">Diğer</option>
                </select>
              </div>

              {/* Tarih */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Fatura / İşlem Tarihi
                </label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                />
              </div>

              {/* Tutar */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Toplam Tutar (₺) <span className="text-status-danger-text">*</span>
                </label>
                <div className="relative">
                  <input
                    {...amountInputProps}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white pl-3.5 pr-8 text-sm font-semibold text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-text-secondary">
                    ₺
                  </span>
                </div>
              </div>

              {/* KDV Oranı */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  KDV Oranı (%)
                </label>
                <select
                  value={taxRate}
                  onChange={(e) => setTaxRate(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                >
                  <option value={0}>%0 (Muaf / İstisna)</option>
                  <option value={1}>%1 (Özel Tıbbi)</option>
                  <option value={10}>%10 (Tıbbi Sarf & İlaç)</option>
                  <option value={20}>%20 (Standart KDV)</option>
                </select>
              </div>

              {/* Hesap Tipi (Cari / Kasa / Banka) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Hesap Tipi
                </label>
                <select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                >
                  <option value="Cari Hesap">Cari Hesap</option>
                  <option value="Kasa (Nakit)">Kasa (Nakit)</option>
                  <option value="Banka Hesabı">Banka Hesabı</option>
                  <option value="Kredi Kartı">Kurumsal Kredi Kartı</option>
                </select>
              </div>

              {/* Para Birimi */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Para Birimi
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                >
                  <option value="TRY">Türk Lirası (TRY)</option>
                  <option value="USD">Amerikan Doları (USD)</option>
                  <option value="EUR">Euro (EUR)</option>
                </select>
              </div>

              {/* Vergi Dairesi & Numarası */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Vergi Dairesi / No
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={taxOffice}
                    onChange={(e) => setTaxOffice(e.target.value)}
                    placeholder="Kadıköy V.D."
                    className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3 text-xs text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 dark:placeholder-text-placeholder"
                  />
                  <input
                    type="text"
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                    placeholder="Vergi No"
                    className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3 text-xs text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 dark:placeholder-text-placeholder"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* KART 2: İletişim Bilgileri */}
          <div className="rounded-2xl bg-neutral-surface p-6 border border-neutral-border shadow-xs">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-neutral-border">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-800 dark:bg-neutral-white dark:text-status-success-text">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-text-primary">
                    2. İletişim Bilgileri
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Tedarikçi yetkili ve adres iletişim kanalları
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-text-secondary bg-neutral-track px-2.5 py-1 rounded-lg">
                İletişim & Lokasyon
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Yetkili */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Yetkili Ad Soyad
                </label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="Ahmet Yılmaz"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* Cep Telefonu */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Cep Telefonu
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0532 XXX XX XX"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* Sabit Telefon */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Sabit Telefon
                </label>
                <input
                  type="text"
                  value={landlinePhone}
                  onChange={(e) => setLandlinePhone(e.target.value)}
                  placeholder="0216 XXX XX XX"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* E-posta */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  E-posta Adresi
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="muhasebe@tedarikci.com"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* Ülke */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Ülke
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800"
                />
              </div>

              {/* Şehir */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Şehir
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800"
                >
                  <option value="">Belirtilmedi</option>
                  <option value="İstanbul">İstanbul</option>
                  <option value="Ankara">Ankara</option>
                  <option value="İzmir">İzmir</option>
                  <option value="Bursa">Bursa</option>
                  <option value="Antalya">Antalya</option>
                  <option value="Kocaeli">Kocaeli</option>
                  <option value="Diğer">Diğer</option>
                </select>
              </div>

              {/* İlçe */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  İlçe
                </label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Kadıköy"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* Posta Kodu */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Posta Kodu
                </label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="34710"
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 dark:placeholder-text-placeholder"
                />
              </div>

              {/* Adres (Tam Satır) */}
              <div className="md:col-span-2 lg:col-span-4 flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Firma / Fatura Açık Adresi
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Fatura ve teslimat adresi..."
                  className="w-full rounded-xl border border-neutral-border bg-neutral-white p-3 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:placeholder-text-placeholder"
                />
              </div>
            </div>
          </div>

          {/* KART 3: Diğer Bilgiler */}
          <div className="rounded-2xl bg-neutral-surface p-6 border border-neutral-border shadow-xs">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-neutral-border">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-800 dark:bg-neutral-white dark:text-status-success-text">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-text-primary">
                    3. Diğer Bilgiler
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Ödeme koşulları, görevliler ve klinik açıklamaları
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-text-secondary bg-neutral-track px-2.5 py-1 rounded-lg">
                Koşullar & Notlar
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
              {/* Çalışma Koşulları */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Çalışma Koşulları (Vade)
                </label>
                <select
                  value={workingConditions}
                  onChange={(e) => setWorkingConditions(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                >
                  <option value="">Belirtilmedi</option>
                  <option value="Peşin">Peşin Ödeme</option>
                  <option value="15 Gün Vade">15 Gün Vade</option>
                  <option value="30 Gün Vade">30 Gün Vade</option>
                  <option value="60 Gün Vade">60 Gün Vade</option>
                  <option value="Konsinye">Konsinye Malzeme</option>
                </select>
              </div>

              {/* Ödeme Şekli */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Ödeme Şekli
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                >
                  <option value="Havale/EFT">Havale / EFT</option>
                  <option value="Kredi Kartı">Kredi Kartı</option>
                  <option value="Nakit">Nakit Ödeme</option>
                </select>
              </div>

              {/* Durum */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Ödeme Durumu
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as typeof status)}
                  className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
                >
                  <option value="Ödendi">Ödendi (Kapalı)</option>
                  <option value="Bekliyor">Ödeme Bekliyor</option>
                  <option value="Taksitli">Taksitli Plan</option>
                  <option value="İptal">İptal Edildi</option>
                </select>
              </div>
            </div>

            {/* Görevli Personel Bilgileri Tablosu */}
            <div className="mt-4 rounded-xl border border-neutral-border bg-neutral-white p-4">
              <span className="text-xs font-bold text-text-primary mb-3 block">
                İlgili Kişiler & Görevliler
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                {/* Yetkili */}
                <div className="rounded-lg bg-neutral-surface p-3 border border-neutral-border">
                  <span className="font-semibold text-green-500 block mb-2 dark:text-status-success-text">
                    Firma Yetkilisi
                  </span>
                  <div className="flex flex-col gap-1.5">
                    <input
                      type="text"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Ad Soyad"
                      className="rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none dark:placeholder-text-placeholder"
                    />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Cep Telefonu"
                      className="rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none dark:placeholder-text-placeholder"
                    />
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="E-posta"
                      className="rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none dark:placeholder-text-placeholder"
                    />
                  </div>
                </div>

                {/* Plasiyer */}
                <div className="rounded-lg bg-neutral-surface p-3 border border-neutral-border">
                  <span className="font-semibold text-green-500 block mb-2 dark:text-status-success-text">
                    Plasiyer / Müşteri Temsilcisi
                  </span>
                  <div className="flex flex-col gap-1.5">
                    <input
                      type="text"
                      value={salesRep}
                      onChange={(e) => setSalesRep(e.target.value)}
                      placeholder="Ad Soyad"
                      className="rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none dark:placeholder-text-placeholder"
                    />
                    <input
                      type="text"
                      value={salesRepPhone}
                      onChange={(e) => setSalesRepPhone(e.target.value)}
                      placeholder="Cep Telefonu"
                      className="rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none dark:placeholder-text-placeholder"
                    />
                    <input
                      type="text"
                      value={salesRepEmail}
                      onChange={(e) => setSalesRepEmail(e.target.value)}
                      placeholder="E-posta"
                      className="rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none dark:placeholder-text-placeholder"
                    />
                  </div>
                </div>

                {/* Teknisyen */}
                <div className="rounded-lg bg-neutral-surface p-3 border border-neutral-border">
                  <span className="font-semibold text-green-500 block mb-2 dark:text-status-success-text">
                    Laboratuvar Teknisyeni
                  </span>
                  <div className="flex flex-col gap-1.5">
                    <input
                      type="text"
                      value={technician}
                      onChange={(e) => setTechnician(e.target.value)}
                      placeholder="Ad Soyad"
                      className="rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none dark:placeholder-text-placeholder"
                    />
                    <input
                      type="text"
                      value={technicianPhone}
                      onChange={(e) => setTechnicianPhone(e.target.value)}
                      placeholder="Cep Telefonu"
                      className="rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none dark:placeholder-text-placeholder"
                    />
                    <input
                      type="text"
                      value={technicianEmail}
                      onChange={(e) => setTechnicianEmail(e.target.value)}
                      placeholder="E-posta"
                      className="rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none dark:placeholder-text-placeholder"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Açıklama */}
            <div className="mt-4 flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary">
                Klinik Açıklama & Fatura Notları
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Gider kalemi, sipariş veya teslimatla ilgili ek açıklamalar..."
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
                {editingId ? "Yeni Kayda Geç" : "Formu Temizle"}
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrintGiderKarti}
                className="flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-track hover:bg-neutral-border px-4 py-2.5 text-xs font-semibold text-text-primary transition-colors shadow-2xs cursor-pointer"
              >
                <Printer className="h-4 w-4 text-text-secondary" />
                Kartı Yazdır
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-green-800 hover:bg-green-700 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors shadow-sm cursor-pointer dark:hover:bg-green-500"
              >
                <Check className="h-4 w-4" />
                {editingId ? "Gider Kartını Güncelle" : "Gider Kartını Kaydet"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: GİDER HAREKETLERİ & RAPOR (Mevcut Finansal Akış)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === "hareketler" && (
        <LoadState {...loadStatus} title="Hareketler Yüklenemedi" size="page" skeleton={<PageSkeleton />}>
          {/* 4 Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Net Kasa */}
            <div className="rounded-2xl bg-gradient-to-br from-green-800 to-green-900 p-5 text-white shadow-sm border border-green-800/50">
              <span className="text-xs font-medium text-green-200">Net Kasa</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums tracking-tight">
                  {formatCurrency(netKasa)} ₺
                </span>
              </div>
              <p className="mt-2 text-[11px] text-green-200/80">Tüm nakit ve kart akışı dahil</p>
            </div>

            {/* Toplam Gelir */}
            <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
              <span className="text-xs font-medium text-text-secondary">Toplam Tahsilat</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums tracking-tight text-status-success-text">
                  +{formatCurrency(totalGelir)} ₺
                </span>
                <span className="text-xs font-semibold text-status-success-text bg-status-success-bg px-2 py-0.5 rounded-full">
                  Gelir
                </span>
              </div>
              <p className="mt-2 text-[11px] text-text-secondary">Hasta ödemeleri & POS akışı</p>
            </div>

            {/* Toplam Gider */}
            <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
              <span className="text-xs font-medium text-text-secondary">Klinik Giderleri</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums tracking-tight text-status-danger-text">
                  -{formatCurrency(totalGider)} ₺
                </span>
                <span className="text-xs font-semibold text-status-danger-text bg-status-danger-bg px-2 py-0.5 rounded-full">
                  Gider
                </span>
              </div>
              <p className="mt-2 text-[11px] text-text-secondary">Laboratuvar & malzeme alımları</p>
            </div>

            {/* Bekleyen Alacaklar */}
            <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
              <span className="text-xs font-medium text-text-secondary">Bekleyen Alacaklar</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums tracking-tight text-status-warning-text">
                  {formatCurrency(overview.receivables)} ₺
                </span>
                <span className="text-xs font-semibold text-status-warning-text bg-status-warning-bg px-2 py-0.5 rounded-full">
                  Alacak
                </span>
              </div>
              <p className="mt-2 text-[11px] text-text-secondary">Hastaların açık hesap bakiyeleri</p>
            </div>
          </div>

          {/* Filter Tabs & Search */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-neutral-surface p-4 border border-neutral-border shadow-xs">
            <div className="flex items-center gap-2">
              {["Tümü", "Gelir", "Gider"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterType(t)}
                  className={cn(
                    "rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    filterType === t
                      ? "bg-green-800 text-white shadow-2xs"
                      : "bg-neutral-track text-text-secondary hover:bg-neutral-border hover:text-text-primary"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Method filter */}
              <div className="flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-text-secondary" />
                <select
                  value={filterMethod}
                  onChange={(e) => setFilterMethod(e.target.value)}
                  className="rounded-xl border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs text-text-primary outline-none focus:border-green-800"
                >
                  <option value="Tümü">Tüm Ödeme Yöntemleri</option>
                  <option value="Kredi Kartı">Kredi Kartı</option>
                  <option value="Nakit">Nakit</option>
                  <option value="Havale/EFT">Havale / EFT</option>
                </select>
              </div>

              {/* Search input */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary" />
                <input
                  type="text"
                  placeholder="Kayıt veya firma ara..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 w-48 sm:w-60 rounded-xl border border-neutral-border bg-neutral-white pl-8 pr-3 text-xs text-text-primary outline-none placeholder:text-text-secondary/60 focus:border-green-800 dark:placeholder-text-placeholder"
                />
              </div>

            </div>
          </div>

          {/* Transactions Table */}
          <div className="rounded-2xl bg-neutral-surface border border-neutral-border overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-xs">
                <thead className="bg-neutral-track border-b border-neutral-border text-text-secondary font-semibold">
                  <tr>
                    <th className="py-3 px-4">Tarih</th>
                    <th className="py-3 px-4">Açıklama / Kişi / Firma</th>
                    <th className="py-3 px-4">Tür</th>
                    <th className="py-3 px-4">Kategori / Masraf Türü</th>
                    <th className="py-3 px-4">Ödeme Yöntemi</th>
                    <th className="py-3 px-4">Sorumlu / Hekim</th>
                    <th className="py-3 px-4 text-right">Tutar</th>
                    <th className="py-3 px-4 text-center">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-border">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-6">
                        {transactions.length === 0 ? (
                          <EmptyState
                            icon={Wallet}
                            message="Henüz Kasa Hareketi Yok"
                            subMessage="Alınan tahsilatlar ve kaydedilen giderler burada listelenir."
                            action={{ label: "Yeni Gider Kartı", onClick: () => setActiveTab("gider-karti") }}
                          />
                        ) : (
                          <EmptyState
                            variant="filter"
                            message="Eşleşen Kayıt Bulunamadı"
                            subMessage="Aramanızla veya filtrelerle eşleşen hareket yok."
                            action={{
                              label: "Filtreleri Temizle",
                              onClick: () => {
                                setSearch("");
                                setFilterMethod("Tümü");
                                setFilterType("Tümü");
                              },
                            }}
                          />
                        )}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((t) => (
                      <tr
                        key={t.id}
                        className="hover:bg-neutral-bg/70 transition-colors group cursor-default dark:hover:bg-neutral-bg/60"
                      >
                        <td className="py-3 px-4 tabular-nums text-text-secondary whitespace-nowrap">
                          {t.date}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-text-primary">
                              {t.patientName}
                            </span>
                            {t.invoiceNo && (
                              <span className="text-[10px] text-text-secondary tabular-nums">
                                Fatura: {t.invoiceNo}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={cn(
                              "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold",
                              isIncome(t)
                                ? "bg-status-success-bg text-status-success-text"
                                : "bg-status-danger-bg text-status-danger-text"
                            )}
                          >
                            {t.amount < 0 ? "- İade" : t.type === "Gelir" ? "+ Gelir" : "- Gider"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-text-primary font-medium">
                          {t.category}
                        </td>
                        <td className="py-3 px-4 text-text-secondary whitespace-nowrap">
                          {t.method}
                        </td>
                        <td className="py-3 px-4 text-text-secondary whitespace-nowrap">
                          {t.dentist}
                        </td>
                        <td
                          className={cn(
                            "py-3 px-4 text-right tabular-nums font-bold whitespace-nowrap text-sm",
                            isIncome(t) ? "text-status-success-text" : "text-status-danger-text"
                          )}
                        >
                          {isIncome(t) ? "+" : "-"}
                          {formatCurrency(Math.abs(t.amount))} ₺
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {t.type === "Gider" && (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleLoadTransactionToForm(t)}
                              className="rounded-lg p-1.5 text-text-secondary hover:bg-neutral-soft hover:text-text-primary transition-colors cursor-pointer"
                              title="Gider Kartında Düzenle"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(t)}
                              className="rounded-lg p-1.5 text-text-secondary hover:bg-status-danger-bg hover:text-status-danger-text transition-colors cursor-pointer"
                              title="Kaydı Sil"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </LoadState>
      )}
    </div>
  );
}
