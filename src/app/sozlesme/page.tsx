"use client";

import React, { Suspense, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import BannerHeader from "@/components/layout/BannerHeader";
import { ContractDocument } from "@/components/documents/ContractDocument";
import { ContractDetailModal } from "@/components/legal/ContractDetailModal";
import { SignedFilesDialog } from "@/components/legal/SignedFilesDialog";
import { useAuth } from "@/lib/auth-context";
import { consentFormParagraphs, privacyNoticeParagraphs } from "@/lib/kvkk-texts";
import { useModal } from "@/components/modals/ModalContext";
import { formatCurrency } from "@/lib/utils";
import PatientSelect from "@/components/ui/PatientSelect";
import StaffSelect from "@/components/ui/StaffSelect";
import { toTrDate } from "@/lib/account-client";
import { amountInputProps, parseAmount } from "@/lib/amount";
import { documentIdentity, signatureState, type ContractRecord } from "@/lib/documents";
import { useContracts } from "@/lib/documents-client";
import { createPlanFromContract } from "@/lib/payment-plan-client";
import {
  ScrollText,
  Search,
  Plus,
  Printer,
  Clock,
  Shield,
  CreditCard,
  Eye,
  PenTool,
  Image as ImageIcon,
  CheckCircle2,
  XCircle,
  X,
  Calendar,
  Lock,
} from "lucide-react";
import { maskPhone } from "@/lib/mask";
import EmptyState from "@/components/ui/EmptyState";
import LoadState from "@/components/ui/LoadState";
import { whenLoaded } from "@/lib/use-resource";

export default function SozlesmePage() {
  return (
    <Suspense fallback={null}>
      <SozlesmePageContent />
    </Suspense>
  );
}

function SozlesmePageContent() {
  // Belgeler > Oluştur opens the page with the chosen patient (?hasta=<id>).
  const requestedPatientId = useSearchParams().get("hasta") ?? "";
  const { showToast, openPrintPreview, openPrintDocument, confirm } = useModal();
  const { user } = useAuth();
  const { items: contracts, status, create, update, reload } = useContracts();

  const handleCreatePlan = async (contract: ContractRecord) => {
    const installments = `${formatCurrency(contract.downPayment)} TL peşinat ve ${contract.installmentCount} aylık taksit`;
    const ok = await confirm({
      title: "Ödeme Planı Oluşturulsun mu?",
      description: `${contract.patientName} için ${installments} ile ödeme planı oluşturulacak. İlk taksit bir ay sonra.`,
      confirmLabel: "Planı Oluştur",
      tone: "primary",
    });
    if (!ok) return;
    try {
      await createPlanFromContract(contract.id);
      showToast(`Ödeme planı oluşturuldu. Hastanın Hesap sayfasında görünür.`, "success");
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("Tümü");
  const [selectedStatus, setSelectedStatus] = useState<string>("Tümü");

  // Modals state
  const [selectedContractForPreview, setSelectedContractForPreview] = useState<ContractRecord | null>(null);
  /** The contract whose signature or photos are open; read from the list, so new photos show up. */
  const [signingId, setSigningId] = useState<string | null>(null);
  const signingContract = contracts.find((c) => c.id === signingId);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(requestedPatientId !== "");

  // New Contract Form State
  const [newPatientId, setNewPatientId] = useState(requestedPatientId);
  const [newContractType, setNewContractType] = useState<ContractRecord["contractType"]>("Tedavi Sözleşmesi");
  const [newScope, setNewScope] = useState("");
  const [newDentistId, setNewDentistId] = useState("");
  const [newTotalAmount, setNewTotalAmount] = useState("");
  const [newDownPayment, setNewDownPayment] = useState("");
  const [newInstallments, setNewInstallments] = useState<number>(4);
  const [newWarranty, setNewWarranty] = useState("");
  const [newNotes, setNewNotes] = useState("");

  // Filtering
  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      const matchSearch =
        c.patientName.toLocaleLowerCase("tr-TR").includes(searchQuery.toLocaleLowerCase("tr-TR")) ||
        c.patientTc.includes(searchQuery) ||
        c.patientPassportNo.includes(searchQuery.trim().toUpperCase()) ||
        c.contractNo.toLocaleLowerCase("tr-TR").includes(searchQuery.toLocaleLowerCase("tr-TR")) ||
        c.treatmentScope.toLocaleLowerCase("tr-TR").includes(searchQuery.toLocaleLowerCase("tr-TR")) ||
        c.doctorName.toLocaleLowerCase("tr-TR").includes(searchQuery.toLocaleLowerCase("tr-TR"));

      const matchType =
        selectedType === "Tümü" || c.contractType === selectedType;

      const matchStatus =
        selectedStatus === "Tümü" || c.status === selectedStatus;

      return matchSearch && matchType && matchStatus;
    });
  }, [contracts, searchQuery, selectedType, selectedStatus]);

  // Statistics
  const stats = useMemo(() => {
    const active = contracts.filter((c) => c.status === "Yürürlükte").length;
    const pending = contracts.filter((c) => c.status === "Onay Bekliyor").length;
    const totalVolume = contracts.reduce((acc, curr) => acc + curr.totalAmount, 0);
    const warrantyCount = contracts.filter((c) => c.warrantyPeriod).length;
    return { active, pending, totalVolume, warrantyCount };
  }, [contracts]);

  /** The privacy notice and the consent form; without a patient, a blank copy to fill in by hand. */
  const printKvkkTexts = (patientName = "", date = "") =>
    openPrintPreview({
      type: "kvkk",
      title: "Aydınlatma Metni ve Açık Rıza Beyanı",
      patientName,
      date,
      paragraphs: [...privacyNoticeParagraphs(user.clinicName), ...consentFormParagraphs(null)],
    });

  const handlePrintContract = (c: ContractRecord) => {
    if (c.contractType === "Tedavi Sözleşmesi" || c.contractType === "Taksitli Ödeme Anlaşması") {
      openPrintDocument({ title: `${c.contractType} — ${c.contractNo}`, content: <ContractDocument contract={c} /> });
      return;
    }
    if (c.contractType === "KVKK & Açık Rıza") {
      printKvkkTexts(c.patientName, toTrDate(c.startDate));
      return;
    }
    const identity = documentIdentity(c);
    openPrintPreview({
      type: "consent",
      title: `${c.contractType} — ${c.contractNo}`,
      patientName: c.patientName,
      date: toTrDate(c.startDate),
      doctorName: c.doctorName,
      extraInfo: {
        "Belge No": c.contractNo,
        [identity.label]: identity.masked,
        Telefon: maskPhone(c.patientPhone),
        "Garanti Süresi": c.warrantyPeriod || "-",
      },
      items: [
        { name: "Garanti Kapsamındaki Tedavi", detail: c.treatmentScope },
        ...(c.notes ? [{ name: "Özel Maddeler", detail: c.notes }] : []),
      ],
    });
  };

  const fail = (err: unknown) => showToast(err instanceof Error ? err.message : "İşlem başarısız.", "error");

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientId || !newScope.trim()) {
      showToast("Lütfen hasta ve tedavi kapsamını seçiniz.", "warning");
      return;
    }
    const totalAmount = parseAmount(newTotalAmount) ?? 0;
    const downPayment = parseAmount(newDownPayment) ?? 0;
    if (downPayment > totalAmount) {
      showToast("Peşinat toplam tutardan büyük olamaz.", "error");
      return;
    }
    try {
      const created = await create({
        patientId: newPatientId,
        dentistId: newDentistId || undefined,
        contractType: newContractType,
        treatmentScope: newScope.trim(),
        totalAmount,
        downPayment,
        installmentCount: Math.max(1, Number(newInstallments) || 1),
        warrantyPeriod: newWarranty.trim() || undefined,
        notes: newNotes.trim() || undefined,
      });
      setIsCreateModalOpen(false);
      showToast(`${created.contractNo} numaralı sözleşme hazırlandı, hasta onayı bekleniyor.`, "success");
      setNewPatientId("");
      setNewScope("");
      setNewNotes("");
      setNewWarranty("");
      setNewTotalAmount("");
      setNewDownPayment("");
    } catch (err) {
      fail(err);
    }
  };

  /** Moves a contract to a new status; going into force from "Onay Bekliyor" records the patient's signature. */
  const handleStatusChange = async (c: ContractRecord, status: ContractRecord["status"]) => {
    if (status === "Feshedildi") {
      const ok = await confirm({
        title: "Sözleşme Feshedilsin mi?",
        description: `${c.contractNo} numaralı sözleşme feshedildi olarak işaretlenecek.`,
        confirmLabel: "Sözleşmeyi Feshet",
      });
      if (!ok) return;
    }
    try {
      const updated = await update(c.id, {
        status,
        ...(status === "Yürürlükte" && c.status === "Onay Bekliyor" ? { isSignedDigitally: true } : {}),
      });
      setSelectedContractForPreview(updated);
      showToast(`${c.contractNo} durumu: ${status}.`, "success");
    } catch (err) {
      fail(err);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-bg p-6 lg:p-8 transition-colors">
      <div className="mx-auto max-w-7xl">
        {/* BannerHeader */}
        <BannerHeader
          title="Hizmet & Tedavi Sözleşmeleri"
          description="Klinik-hasta hizmet taahhütnameleri, taksitli tedavi anlaşmaları, implant garanti sertifikaları ve KVKK yasal metinleri yönetimi."
          breadcrumbs={[
            { label: "Ana Sayfa", href: "/" },
            { label: "Belgeler & Hukuk", href: "/belgeler" },
            { label: "Hizmet & Tedavi Sözleşmeleri" },
          ]}
          actions={
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => printKvkkTexts()}
                className="flex items-center gap-2 rounded-xl bg-neutral-soft hover:bg-neutral-border px-4 py-2.5 text-sm font-medium text-text-primary transition-colors"
              >
                <Lock className="h-4 w-4 text-text-secondary" />
                KVKK Metnini Yazdır
              </button>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-green-800 hover:bg-green-700 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors"
              >
                <Plus className="h-4 w-4" />
                Yeni Sözleşme Düzenle
              </button>
            </div>
          }
        />

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-secondary">Aktif Yürürlükteki Sözleşmeler</span>
              <div className="rounded-xl bg-status-success-bg p-2">
                <ScrollText className="h-5 w-5 text-status-success-text" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-serif font-bold text-text-primary">{whenLoaded(status, stats.active)}</span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">İmzası kaydedilmiş</p>
          </div>

          <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-secondary">Sözleşme Tutarları</span>
              <div className="rounded-xl bg-status-success-bg p-2">
                <CreditCard className="h-5 w-5 text-status-success-text" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-serif font-bold text-text-primary">
                ₺{whenLoaded(status, formatCurrency(stats.totalVolume))}
              </span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">Bütün sözleşmelerin toplamı</p>
          </div>

          <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-secondary">Garanti Kapsamındaki Tedaviler</span>
              <div className="rounded-xl bg-status-warning-bg p-2">
                <Shield className="h-5 w-5 text-status-warning-text" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-serif font-bold text-status-warning-text">
                {whenLoaded(status, stats.warrantyCount)} Vaka
              </span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">Garanti süresi yazılmış sözleşmeler</p>
          </div>

          <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-secondary">Onay & İmza Bekleyen</span>
              <div className="rounded-xl bg-status-warning-bg p-2">
                <Clock className="h-5 w-5 text-status-warning-text" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-serif font-bold text-status-warning-text">{whenLoaded(status, stats.pending)}</span>
              <span className="text-xs text-status-warning-text font-medium">İmza bekliyor</span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">Hasta imzası henüz kaydedilmedi</p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 mb-6 shadow-xs">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-placeholder" />
              <input
                type="text"
                placeholder="Sözleşme No, Hasta Adı, TC Kimlik veya Tedavi ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-neutral-border bg-neutral-white pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder-text-placeholder focus:outline-hidden focus:ring-2 focus:ring-green-800"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-icon-muted hover:text-status-neutral-text"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Contract Type Dropdown */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2.5 text-sm font-medium text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
              >
                <option value="Tümü">Tüm Sözleşme Türleri</option>
                <option value="Tedavi Sözleşmesi">Tedavi Sözleşmesi</option>
                <option value="Taksitli Ödeme Anlaşması">Taksitli Ödeme Anlaşması</option>
                <option value="Garanti Sertifikası">Garanti Sertifikası</option>
                <option value="KVKK & Açık Rıza">KVKK & Açık Rıza</option>
              </select>

              {/* Status Dropdown */}
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2.5 text-sm font-medium text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
              >
                <option value="Tümü">Tüm Durumlar</option>
                <option value="Yürürlükte">Yürürlükte (İmzalı)</option>
                <option value="Onay Bekliyor">Onay Bekliyor</option>
                <option value="Tamamlandı">Tamamlandı</option>
                <option value="Feshedildi">Feshedildi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Contracts Table */}
        <div className="rounded-2xl border border-neutral-border bg-neutral-surface shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-border bg-neutral-track/60 text-xs text-text-secondary">
                  <th className="py-3.5 px-4 font-semibold">Sözleşme No & Tarih</th>
                  <th className="py-3.5 px-4 font-semibold">Hasta Bilgisi</th>
                  <th className="py-3.5 px-4 font-semibold">Sözleşme Türü</th>
                  <th className="py-3.5 px-4 font-semibold">Tedavi Kapsamı</th>
                  <th className="py-3.5 px-4 font-semibold">Mali Tutar / Plan</th>
                  <th className="py-3.5 px-4 font-semibold">Durum</th>
                  <th className="py-3.5 px-4 font-semibold text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-border/70 text-sm">
                {!status.ready ? (
                  <tr>
                    <td colSpan={7} className="p-6">
                      <LoadState {...status} title="Sözleşmeler Yüklenemedi" />
                    </td>
                  </tr>
                ) : filteredContracts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6">
                      {contracts.length === 0 ? (
                        <EmptyState
                          icon={ScrollText}
                          message="Henüz Sözleşme Yok"
                          subMessage="Hastalarınızla yaptığınız sözleşmeler burada listelenir."
                          action={{ label: "Yeni Sözleşme", onClick: () => setIsCreateModalOpen(true) }}
                        />
                      ) : (
                        <EmptyState
                          variant="filter"
                          message="Eşleşen Kayıt Bulunamadı"
                          subMessage="Aramanızla veya filtrelerle eşleşen sözleşme yok."
                          action={{
                            label: "Filtreleri Temizle",
                            onClick: () => {
                              setSearchQuery("");
                              setSelectedType("Tümü");
                              setSelectedStatus("Tümü");
                            },
                          }}
                        />
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredContracts.map((contract) => (
                    <tr
                      key={contract.id}
                      className="hover:bg-neutral-track/30 dark:hover:bg-neutral-track/40 transition-colors"
                    >
                      {/* Contract No & Date */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="tabular-nums text-xs font-semibold text-text-primary">
                          {contract.contractNo}
                        </div>
                        <div className="text-xs text-text-secondary mt-0.5 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {toTrDate(contract.startDate)}
                        </div>
                      </td>

                      {/* Patient */}
                      <td className="py-4 px-4">
                        <div className="font-medium text-text-primary flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-status-success-bg flex items-center justify-center text-xs font-bold text-green-800 dark:text-green-100">
                            {contract.patientName.charAt(0)}
                          </div>
                          <div>
                            <div>{contract.patientName}</div>
                            <div className="text-xs text-text-secondary tabular-nums">
                              {documentIdentity(contract).label}: {documentIdentity(contract).value}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="inline-block rounded-md bg-neutral-soft px-2.5 py-1 text-xs font-semibold text-text-primary">
                          {contract.contractType}
                        </span>
                      </td>

                      {/* Scope & Warranty */}
                      <td className="py-4 px-4 max-w-xs">
                        <div className="font-medium text-text-primary truncate" title={contract.treatmentScope}>
                          {contract.treatmentScope}
                        </div>
                        {contract.warrantyPeriod && (
                          <div className="text-xs text-status-warning-text mt-0.5 flex items-center gap-1">
                            <Shield className="h-3 w-3 shrink-0" />
                            <span className="truncate">{contract.warrantyPeriod}</span>
                          </div>
                        )}
                      </td>

                      {/* Financials */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {contract.totalAmount > 0 ? (
                          <div>
                            <div className="font-semibold text-text-primary">
                              ₺{formatCurrency(contract.totalAmount)}
                            </div>
                            <div className="text-xs text-text-secondary">
                              {contract.installmentCount > 1 ? `${contract.installmentCount} Taksit` : "Peşin / Havale"}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-text-secondary italic">
                            Yasal Rıza / Ücretsiz
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {contract.status === "Yürürlükte" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-status-success-bg text-status-success-text">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Yürürlükte
                          </span>
                        ) : contract.status === "Onay Bekliyor" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-status-warning-bg text-status-warning-text">
                            <Clock className="h-3.5 w-3.5" />
                            İmza Bekliyor
                          </span>
                        ) : contract.status === "Tamamlandı" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-track text-status-neutral-text">
                            Tamamlandı
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-status-danger-bg text-status-danger-text">
                            <XCircle className="h-3.5 w-3.5" />
                            Feshedildi
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Full PDF Preview */}
                          <button
                            onClick={() => setSelectedContractForPreview(contract)}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-neutral-soft transition-colors"
                            title="Ayrıntı ve Durum"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {/* Print via system */}
                          <button
                            onClick={() => handlePrintContract(contract)}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-neutral-soft transition-colors"
                            title="Yazdır"
                          >
                            <Printer className="h-4 w-4" />
                          </button>

                          {/* Payment plan from the contract's total, down payment and installments */}
                          {contract.status !== "Feshedildi" && contract.totalAmount > contract.downPayment && (
                            <button
                              onClick={() => handleCreatePlan(contract)}
                              className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-neutral-soft transition-colors"
                              title="Ödeme Planı Oluştur"
                              aria-label="Ödeme Planı Oluştur"
                            >
                              <CreditCard className="h-4 w-4" />
                            </button>
                          )}

                          {/* Signature and photos of the signed paper */}
                          {contract.status === "Onay Bekliyor" ? (
                            <button
                              onClick={() => setSigningId(contract.id)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-800 hover:bg-green-700 text-white text-xs font-medium transition-colors"
                              title="Hasta imzaladığında kaydediniz"
                            >
                              <PenTool className="h-3.5 w-3.5" />
                              <span>İmzayı Kaydet</span>
                            </button>
                          ) : (
                            (contract.status !== "Feshedildi" || contract.fileIds.length > 0) && (
                              <button
                                onClick={() => setSigningId(contract.id)}
                                className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-neutral-soft transition-colors"
                                title={contract.fileIds.length > 0 ? "İmzalı Belgeyi Gör" : "İmzalı Belgenin Fotoğrafını Ekle"}
                              >
                                <ImageIcon className="h-4 w-4" />
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {selectedContractForPreview && (
          <ContractDetailModal
            contract={selectedContractForPreview}
            onClose={() => setSelectedContractForPreview(null)}
            onPrint={() => handlePrintContract(selectedContractForPreview)}
            onStatusChange={(status) => handleStatusChange(selectedContractForPreview, status)}
          />
        )}

        {signingContract && (
          <SignedFilesDialog
            doc={{
              type: "contract",
              id: signingContract.id,
              title: `${signingContract.contractType} ${signingContract.contractNo}`,
              patientName: signingContract.patientName,
              state: signatureState(signingContract.status),
              fileIds: signingContract.fileIds,
            }}
            onClose={() => setSigningId(null)}
            onChanged={reload}
          />
        )}

        {/* Modal 2: Yeni Sözleşme Düzenle Modalı */}
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-neutral-surface border border-neutral-border p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-neutral-border pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-green-800 p-2 text-white">
                    <Plus className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-text-primary">
                      Yeni Tedavi / Garanti Sözleşmesi
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Hastaya özel tedavi taahhütnamesi ve mali takvim oluşturun.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsCreateModalOpen(false)}
                  className="rounded-lg p-1 text-text-icon-muted hover:text-status-neutral-text"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreateContract} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                    Hasta *
                  </label>
                  <PatientSelect required value={newPatientId} onChange={setNewPatientId} className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2 text-sm text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800" />
                  <p className="mt-1 text-[11px] text-text-secondary">T.C. kimlik ve telefon hasta kartından alınır.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                      Sorumlu Hekim
                    </label>
                    <StaffSelect value={newDentistId} onChange={setNewDentistId} className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2 text-sm text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800" />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                      Sözleşme Türü
                    </label>
                    <select
                      value={newContractType}
                      onChange={(e) =>
                        setNewContractType(e.target.value as ContractRecord["contractType"])
                      }
                      className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3 py-2 text-xs font-semibold text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                    >
                      <option value="Tedavi Sözleşmesi">Tedavi Sözleşmesi</option>
                      <option value="Taksitli Ödeme Anlaşması">Taksitli Ödeme Anlaşması</option>
                      <option value="Garanti Sertifikası">Garanti Sertifikası</option>
                      <option value="KVKK & Açık Rıza">KVKK & Açık Rıza</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                    Tedavi Kapsamı & Planlanan İşlemler *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: 4 Adet Titanyum İmplant + Zirkonyum Üst Yapı"
                    value={newScope}
                    onChange={(e) => setNewScope(e.target.value)}
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2 text-sm text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                      Toplam Tutar (TL)
                    </label>
                    <input
                      {...amountInputProps}
                      value={newTotalAmount}
                      onChange={(e) => setNewTotalAmount(e.target.value)}
                      className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                      Peşinat (TL)
                    </label>
                    <input
                      {...amountInputProps}
                      value={newDownPayment}
                      onChange={(e) => setNewDownPayment(e.target.value)}
                      className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                      Taksit Sayısı
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={newInstallments}
                      onChange={(e) => setNewInstallments(Number(e.target.value))}
                      className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                    Garanti Şartı & Sertifika Notu
                  </label>
                  <input
                    type="text"
                    value={newWarranty}
                    placeholder="Örn: 5 yıl"
                    onChange={(e) => setNewWarranty(e.target.value)}
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                    Özel Maddeler ve Hekim Şerhleri
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Sözleşmeye ilave edilecek özel şartlar..."
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white p-2.5 text-xs text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-neutral-border pt-4">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-neutral-soft"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 rounded-xl bg-green-800 hover:bg-green-700 px-5 py-2 text-xs font-semibold text-white shadow-xs"
                  >
                    <Plus className="h-4 w-4" />
                    Sözleşmeyi Oluştur
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
