"use client";

import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import React, { useState, useMemo } from "react";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import PatientSelect from "@/components/ui/PatientSelect";
import StaffSelect from "@/components/ui/StaffSelect";
import { SIGNATURE_TYPES, formatDateTime, type ConsentForm } from "@/lib/documents";
import { useConsentForms } from "@/lib/documents-client";
import {
  FileCheck2,
  Search,
  Filter,
  Plus,
  Printer,
  Eye,
  PenTool,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Send,
  Download,
  Calendar,
  User,
  ShieldCheck,
  Stethoscope,
  X,
  FileText,
  RotateCcw,
} from "lucide-react";
import { maskPhone, maskTcNo } from "@/lib/mask";

export default function OnamFormlariPage() {
  const { showToast, openPrintPreview, openSmsModal } = useModal();
  const { items: forms, create, update } = useConsentForms();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Tümü");
  const [selectedStatus, setSelectedStatus] = useState<string>("Tümü");

  // Modals state
  const [selectedFormForDetail, setSelectedFormForDetail] = useState<ConsentForm | null>(null);
  const [selectedFormForSign, setSelectedFormForSign] = useState<ConsentForm | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // New Form Fields
  const [newPatientId, setNewPatientId] = useState("");
  const [signatureType, setSignatureType] = useState<NonNullable<ConsentForm["signatureType"]>>("Dijital Tablet");
  const [newTreatmentCategory, setNewTreatmentCategory] = useState<ConsentForm["treatmentCategory"]>("İmplantoloji");
  const [newTreatmentType, setNewTreatmentType] = useState("Dental İmplant Cerrahi Operasyonu");
  const [newDentistId, setNewDentistId] = useState("");
  const [newRiskLevel, setNewRiskLevel] = useState<ConsentForm["riskLevel"]>("Yüksek Risk");
  const [newNotes, setNewNotes] = useState("");

  // Filtering
  const filteredForms = useMemo(() => {
    return forms.filter((form) => {
      const matchSearch =
        form.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        form.patientTc.includes(searchQuery) ||
        form.protocolNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        form.doctorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        form.treatmentType.toLowerCase().includes(searchQuery.toLowerCase());

      const matchCategory =
        selectedCategory === "Tümü" || form.treatmentCategory === selectedCategory;

      const matchStatus =
        selectedStatus === "Tümü" || form.status === selectedStatus;

      return matchSearch && matchCategory && matchStatus;
    });
  }, [forms, searchQuery, selectedCategory, selectedStatus]);

  // Statistics
  const stats = useMemo(() => {
    const total = forms.length;
    const signed = forms.filter((f) => f.status === "İmzalandı").length;
    const pending = forms.filter((f) => f.status === "Bekliyor").length;
    const cancelled = forms.filter((f) => f.status === "İptal Edildi").length;
    return { total, signed, pending, cancelled };
  }, [forms]);

  // Actions
  const handleOpenPrint = (form: ConsentForm) => {
    openPrintPreview({
      type: "consent",
      title: `${form.treatmentType} — Aydınlatılmış Onam Formu`,
      patientName: form.patientName,
      date: formatDateTime(form.signedAt || form.createdAt),
      doctorName: form.doctorName,
      extraInfo: {
        "Protokol No": form.protocolNo,
        "T.C. Kimlik": maskTcNo(form.patientTc),
        "Telefon": maskPhone(form.patientPhone),
        "Tedavi Branşı": form.treatmentCategory,
        "Risk Seviyesi": form.riskLevel,
        "Onay Durumu": form.status,
        "İmza Türü": form.signatureType || "Bekleniyor",
      },
      items: [
        { name: "Cerrahi / Klinik Girişim", detail: form.treatmentType },
        { name: "Olası Komplikasyonlar ve Riskler", detail: "Kanama, enfeksiyon, komşu diş/doku hasarı, his kaybı, anestezi komplikasyonları konusunda tam bilgilendirme." },
        { name: "Post-Operatif Hasta Sorumluluğu", detail: "İlk 24 saat gargara/tükürme yasağı, reçete edilen antibiyotik/ağrı kesici düzenli kullanımı, acil iletişim kanalları." },
      ],
    });
  };

  const fail = (err: unknown) => showToast(err instanceof Error ? err.message : "İşlem başarısız.", "error");

  const handleSign = async (form: ConsentForm) => {
    try {
      await update(form.id, { status: "İmzalandı", signatureType });
      setSelectedFormForSign(null);
      showToast(`${form.patientName} adına onam formu imzalandı (${signatureType}).`, "success");
    } catch (err) {
      fail(err);
    }
  };

  const handleCancel = async (form: ConsentForm) => {
    try {
      await update(form.id, { status: "İptal Edildi" });
      setSelectedFormForDetail(null);
      showToast(`${form.protocolNo} iptal edildi.`, "info");
    } catch (err) {
      fail(err);
    }
  };

  const handleSendReminderSms = (form: ConsentForm) => {
    openSmsModal(form.patientName, form.patientPhone);
  };

  const handleCreateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientId) {
      showToast("Lütfen hasta seçin.", "error");
      return;
    }
    try {
      const created = await create({
        patientId: newPatientId,
        dentistId: newDentistId || undefined,
        treatmentType: newTreatmentType,
        treatmentCategory: newTreatmentCategory,
        riskLevel: newRiskLevel,
        notes: newNotes.trim() || undefined,
      });
      setIsCreateModalOpen(false);
      showToast(`${created.protocolNo} numaralı aydınlatılmış onam formu oluşturuldu.`, "success");
      setNewPatientId("");
      setNewNotes("");
    } catch (err) {
      fail(err);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-bg p-6 lg:p-8 transition-colors">
      <div className="mx-auto max-w-7xl">
        {/* BannerHeader */}
        <BannerHeader
          title="Aydınlatılmış Onam Formları"
          description="İmplant cerrahisi, endodonti, sedasyon ve ortodontik operasyonlar için yasal aydınlatılmış dijital hasta rıza formları ve dijital imza arşivi."
          breadcrumbs={[
            { label: "Ana Sayfa", href: "/" },
            { label: "Belgeler & Hukuk", href: "/belgeler" },
            { label: "Aydınlatılmış Onam Formları" },
          ]}
          actions={
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  showToast("Onam formları arşivi dışa aktarıldı (CSV/PDF)", "info");
                }}
                className="flex items-center gap-2 rounded-xl bg-neutral-soft hover:bg-neutral-border px-4 py-2.5 text-sm font-medium text-text-primary transition-colors"
              >
                <Download className="h-4 w-4 text-text-secondary" />
                Toplu İndir
              </button>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-green-800 hover:bg-green-700 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors"
              >
                <Plus className="h-4 w-4" />
                Yeni Onam Formu Oluştur
              </button>
            </div>
          }
        />

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-secondary">Toplam Onam Formu</span>
              <div className="rounded-xl bg-status-success-bg p-2">
                <FileCheck2 className="h-5 w-5 text-status-success-text" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-serif font-bold text-text-primary">{stats.total}</span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">Kayıtlı dijital ve fiziki formlar</p>
          </div>

          <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-secondary">İmzalanmış & Onaylı</span>
              <div className="rounded-xl bg-status-success-bg p-2">
                <CheckCircle2 className="h-5 w-5 text-status-success-text" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-serif font-bold text-status-success-text">{stats.signed}</span>
              <span className="text-xs text-text-secondary">
                %{Math.round((stats.signed / (stats.total || 1)) * 100)} oranında
              </span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">Hukuki geçerli rıza kaydı</p>
          </div>

          <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-secondary">İmza Bekleyenler</span>
              <div className="rounded-xl bg-status-warning-bg p-2">
                <Clock className="h-5 w-5 text-status-warning-text" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-serif font-bold text-status-warning-text">{stats.pending}</span>
              <span className="text-xs text-status-warning-text font-medium">Hasta onayı bekleniyor</span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">İşlem öncesi onay zorunlu</p>
          </div>

          <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-secondary">İptal / Reddedilen</span>
              <div className="rounded-xl bg-status-danger-bg p-2">
                <XCircle className="h-5 w-5 text-status-danger-text" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-serif font-bold text-status-danger-text">{stats.cancelled}</span>
              <span className="text-xs text-text-secondary">Hasta vazgeçti</span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">Arşivlenen red beyanları</p>
          </div>
        </div>

        {/* Filter and Search Section */}
        <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 mb-6 shadow-xs">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-placeholder" />
              <input
                type="text"
                placeholder="Hasta adı, T.C. Kimlik, Protokol No veya Hekim ara..."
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

            {/* Category Dropdown */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2.5 text-sm font-medium text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
              >
                <option value="Tümü">Tüm Branşlar</option>
                <option value="İmplantoloji">İmplantoloji</option>
                <option value="Endodonti">Endodonti</option>
                <option value="Çene Cerrahisi">Çene Cerrahisi</option>
                <option value="Anestezi">Genel Anestezi & Sedasyon</option>
                <option value="Ortodonti">Ortodonti</option>
                <option value="Pedodonti">Pedodonti</option>
              </select>

              {/* Status Dropdown */}
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2.5 text-sm font-medium text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
              >
                <option value="Tümü">Tüm Durumlar</option>
                <option value="İmzalandı">İmzalandı (Onaylı)</option>
                <option value="Bekliyor">İmza Bekliyor</option>
                <option value="İptal Edildi">İptal Edildi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content Table */}
        <div className="rounded-2xl border border-neutral-border bg-neutral-surface shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-border bg-neutral-track/60 text-xs uppercase tracking-wider text-text-secondary">
                  <th className="py-3.5 px-4 font-semibold">Protokol & Tarih</th>
                  <th className="py-3.5 px-4 font-semibold">Hasta Bilgileri</th>
                  <th className="py-3.5 px-4 font-semibold">Tedavi & Branş</th>
                  <th className="py-3.5 px-4 font-semibold">Sorumlu Hekim</th>
                  <th className="py-3.5 px-4 font-semibold">Risk Düzeyi</th>
                  <th className="py-3.5 px-4 font-semibold">Durum</th>
                  <th className="py-3.5 px-4 font-semibold text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-border/70 text-sm">
                {filteredForms.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-text-secondary">
                      <AlertCircle className="mx-auto h-8 w-8 text-text-icon-muted mb-2" />
                      Aradığınız kriterlere uygun onam formu bulunamadı.
                    </td>
                  </tr>
                ) : (
                  filteredForms.map((form) => (
                    <tr
                      key={form.id}
                      className="hover:bg-neutral-track/30 dark:hover:bg-neutral-track/40 transition-colors"
                    >
                      {/* Protocol & Date */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-text-primary">
                          {form.protocolNo}
                        </div>
                        <div className="text-xs text-text-secondary mt-0.5 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDateTime(form.createdAt)}
                        </div>
                      </td>

                      {/* Patient Info */}
                      <td className="py-4 px-4">
                        <div className="font-medium text-text-primary flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-status-success-bg flex items-center justify-center text-xs font-bold text-green-800 dark:text-green-100">
                            {form.patientName.charAt(0)}
                          </div>
                          <div>
                            <div>{form.patientName}</div>
                            <div className="text-xs text-text-secondary font-mono">
                              TC: {form.patientTc}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Treatment & Branch */}
                      <td className="py-4 px-4 max-w-xs">
                        <div className="font-medium text-text-primary truncate" title={form.treatmentType}>
                          {form.treatmentType}
                        </div>
                        <div className="inline-block mt-0.5 rounded-md bg-neutral-soft px-2 py-0.5 text-xs text-text-secondary">
                          {form.treatmentCategory}
                        </div>
                      </td>

                      {/* Doctor */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="text-text-primary flex items-center gap-1.5">
                          <Stethoscope className="h-3.5 w-3.5 text-status-success-text" />
                          <span>{form.doctorName}</span>
                        </div>
                      </td>

                      {/* Risk Level */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                            form.riskLevel === "Yüksek Risk"
                              ? "bg-status-danger-bg text-status-danger-text"
                              : form.riskLevel === "Standart Risk"
                              ? "bg-status-warning-bg text-status-warning-text"
                              : "bg-status-success-bg text-status-success-text"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              form.riskLevel === "Yüksek Risk"
                                ? "bg-status-danger-text"
                                : form.riskLevel === "Standart Risk"
                                ? "bg-status-warning-dot"
                                : "bg-green-400"
                            }`}
                          />
                          {form.riskLevel}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {form.status === "İmzalandı" ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-status-success-bg text-status-success-text">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              İmzalandı
                            </span>
                            <div className="text-[11px] text-text-secondary mt-0.5">
                              {form.signatureType}
                            </div>
                          </div>
                        ) : form.status === "Bekliyor" ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-status-warning-bg text-status-warning-text">
                              <Clock className="h-3.5 w-3.5" />
                              İmza Bekliyor
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-status-danger-bg text-status-danger-text">
                            <XCircle className="h-3.5 w-3.5" />
                            İptal Edildi
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Review Details */}
                          <button
                            onClick={() => setSelectedFormForDetail(form)}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-neutral-soft transition-colors"
                            title="Formu İncele"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {/* Digital Sign button if pending */}
                          {form.status === "Bekliyor" && (
                            <button
                              onClick={() => setSelectedFormForSign(form)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-800 hover:bg-green-700 text-white text-xs font-medium transition-colors"
                              title="Tablette İmzalat"
                            >
                              <PenTool className="h-3.5 w-3.5" />
                              <span>İmzalat</span>
                            </button>
                          )}

                          {/* Print / PDF */}
                          <button
                            onClick={() => handleOpenPrint(form)}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-neutral-soft transition-colors"
                            title="Yazdır / PDF Önizle"
                          >
                            <Printer className="h-4 w-4" />
                          </button>

                          {/* SMS Reminder if pending */}
                          {SHOW_SIMULATIONS && form.status === "Bekliyor" && (
                            <button
                              onClick={() => handleSendReminderSms(form)}
                              className="p-1.5 rounded-lg text-status-warning-text hover:bg-status-warning-bg transition-colors"
                              title="SMS Onay Linki Gönder"
                            >
                              <Send className="h-4 w-4" />
                            </button>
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

        {/* Modal 1: Onam Detay & İnceleme Modalı */}
        {selectedFormForDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-neutral-surface border border-neutral-border p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-neutral-border pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-status-success-bg p-2.5">
                    <ShieldCheck className="h-6 w-6 text-status-success-text" />
                  </div>
                  <div>
                    <h3 className="font-serif text-xl font-bold text-text-primary">
                      Aydınlatılmış Onam Belgesi
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Protokol: {selectedFormForDetail.protocolNo}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedFormForDetail(null)}
                  className="rounded-lg p-1.5 text-text-icon-muted hover:bg-neutral-bg hover:text-text-body dark:hover:bg-neutral-glass"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5 space-y-4 text-sm text-text-body">
                {/* Patient & Doctor Box */}
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-neutral-track/60 dark:bg-neutral-track p-3.5">
                  <div>
                    <span className="text-xs font-semibold uppercase text-text-secondary">Hasta</span>
                    <p className="font-medium text-text-primary">{selectedFormForDetail.patientName}</p>
                    <p className="text-xs text-text-secondary">T.C: {selectedFormForDetail.patientTc}</p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase text-text-secondary">Uygulayan Hekim</span>
                    <p className="font-medium text-text-primary">{selectedFormForDetail.doctorName}</p>
                    <p className="text-xs text-text-secondary">Tarih: {formatDateTime(selectedFormForDetail.createdAt)}</p>
                  </div>
                </div>

                {/* Treatment Scope */}
                <div>
                  <h4 className="font-semibold text-text-primary mb-1">Tedavi & Müdahale Kapsamı</h4>
                  <p className="rounded-xl border border-neutral-border bg-neutral-white p-3 text-xs leading-relaxed">
                    {selectedFormForDetail.treatmentType} — Bu işlem sırasında hekimin öngördüğü lokal anestezi, cerrahi insizyon, kemik greftleme, dikiş veya membran uygulaması gibi yardımcı tıbbi gereklilikler hastaya anlatılmıştır.
                  </p>
                </div>

                {/* Risks & Complications */}
                <div>
                  <h4 className="font-semibold text-text-primary mb-1">Aydınlatılan Riskler ve Komplikasyonlar</h4>
                  <ul className="list-disc pl-5 text-xs space-y-1 text-text-secondary">
                    <li>Operasyon sonrasında beklenen hafif/orta şiddette ağrı, şişlik (ödem) ve hematom oluşumu.</li>
                    <li>Alt çenede mandibular sinire komşuluk durumunda geçici veya nadiren kalıcı uyuşukluk (parestezi) ihtimali.</li>
                    <li>Üst çenede sinüs membranı perforasyonu ve greft migrasyonu olasılığı.</li>
                    <li>Kök kanalında alet ayrılması veya kök ucu rezeksiyonu gereksinimi.</li>
                    <li>Hastanın tütün mamulü kullanımı, sistemik hastalıkları veya hijyen eksikliğine bağlı doku reddi riski.</li>
                  </ul>
                </div>

                {/* Signature Status */}
                <div className="rounded-xl border border-neutral-border p-4 bg-neutral-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-text-secondary">Onay ve İmza Durumu</span>
                      <p className="font-semibold text-text-primary">
                        {selectedFormForDetail.status}
                        {selectedFormForDetail.signedAt && ` — ${formatDateTime(selectedFormForDetail.signedAt)}`}
                      </p>
                    </div>
                    {selectedFormForDetail.signatureType && (
                      <span className="rounded-md bg-status-success-bg px-2.5 py-1 text-xs font-medium text-status-success-text">
                        {selectedFormForDetail.signatureType}
                      </span>
                    )}
                  </div>
                  {selectedFormForDetail.notes && (
                    <p className="mt-2 text-xs italic text-text-secondary">
                      Hekim Notu: &quot;{selectedFormForDetail.notes}&quot;
                    </p>
                  )}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="mt-6 flex items-center justify-end gap-3 border-t border-neutral-border pt-4">
                <button
                  onClick={() => handleOpenPrint(selectedFormForDetail)}
                  className="flex items-center gap-2 rounded-xl bg-neutral-soft hover:bg-neutral-border px-4 py-2 text-sm font-medium text-text-primary"
                >
                  <Printer className="h-4 w-4" />
                  Yazdır
                </button>
                {selectedFormForDetail.status === "Bekliyor" && (
                  <button
                    onClick={() => handleCancel(selectedFormForDetail)}
                    className="flex items-center gap-2 rounded-xl border border-neutral-border px-4 py-2 text-sm font-medium text-status-danger-text hover:bg-status-danger-bg"
                  >
                    <XCircle className="h-4 w-4" />
                    İptal Et
                  </button>
                )}
                {selectedFormForDetail.status === "Bekliyor" && (
                  <button
                    onClick={() => {
                      const form = selectedFormForDetail;
                      setSelectedFormForDetail(null);
                      setSelectedFormForSign(form);
                    }}
                    className="flex items-center gap-2 rounded-xl bg-green-800 hover:bg-green-700 px-4 py-2 text-sm font-medium text-white"
                  >
                    <PenTool className="h-4 w-4" />
                    Şimdi İmzalat
                  </button>
                )}
                <button
                  onClick={() => setSelectedFormForDetail(null)}
                  className="rounded-xl border border-neutral-border px-4 py-2 text-sm font-medium text-text-primary"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal 2: Dijital Tablet İmza Simülasyonu Modalı */}
        {selectedFormForSign && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="relative w-full max-w-lg rounded-2xl bg-neutral-surface border border-neutral-border p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-neutral-border pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-green-800 p-2 text-white">
                    <PenTool className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-text-primary">
                      Hasta Dijital İmza Alanı
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Hasta: {selectedFormForSign.patientName}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedFormForSign(null)}
                  className="rounded-lg p-1 text-text-icon-muted hover:text-status-neutral-text"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div className="rounded-xl bg-neutral-track/50 dark:bg-neutral-track p-3 text-xs text-text-body">
                  <strong>Yasal Beyan:</strong> Tedavimle ilgili teşhis, alternatifler ve olası komplikasyonlar tarafıma anlaşılır şekilde aktarılmış olup, tedaviyi özgür irademle kabul ediyorum.
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase text-text-secondary">İmza Türü</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {SIGNATURE_TYPES.map((type) => (
                      <label
                        key={type}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors ${
                          signatureType === type
                            ? "border-green-800 bg-status-success-bg text-text-primary dark:border-status-success-text"
                            : "border-neutral-border bg-neutral-white text-text-body"
                        }`}
                      >
                        <input
                          type="radio"
                          name="signatureType"
                          value={type}
                          checked={signatureType === type}
                          onChange={() => setSignatureType(type)}
                          className="accent-green-800"
                        />
                        {type}
                      </label>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-text-secondary">
                    İmza görüntüsü saklanmaz; formun imzalandığı, zamanı ve imza türü kaydedilir.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-neutral-border pt-4">
                <button
                  onClick={() => setSelectedFormForSign(null)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-text-secondary hover:bg-neutral-soft"
                >
                  Vazgeç
                </button>
                <button
                  onClick={() => handleSign(selectedFormForSign)}
                  className="flex items-center gap-2 rounded-xl bg-green-800 hover:bg-green-700 px-5 py-2 text-sm font-medium text-white shadow-xs"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  İmzayı Onayla ve Kaydet
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal 3: Yeni Onam Formu Oluştur Modalı */}
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-neutral-surface border border-neutral-border p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-neutral-border pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-green-800 p-2 text-white">
                    <Plus className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-text-primary">
                      Yeni Aydınlatılmış Onam Formu Oluştur
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Hastaya özel yasal bilgilendirme ve dijital imza talebi başlatın.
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

              <form onSubmit={handleCreateForm} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                    Hasta *
                  </label>
                  <PatientSelect
                    required
                    value={newPatientId}
                    onChange={setNewPatientId}
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2 text-sm text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                  />
                  <p className="mt-1 text-[11px] text-text-secondary">T.C. kimlik ve telefon hasta kartından alınır.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                      Tedavi Branşı
                    </label>
                    <select
                      value={newTreatmentCategory}
                      onChange={(e) =>
                        setNewTreatmentCategory(e.target.value as ConsentForm["treatmentCategory"])
                      }
                      className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2 text-sm text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                    >
                      <option value="İmplantoloji">İmplantoloji</option>
                      <option value="Endodonti">Endodonti</option>
                      <option value="Çene Cerrahisi">Çene Cerrahisi</option>
                      <option value="Anestezi">Genel Anestezi & Sedasyon</option>
                      <option value="Ortodonti">Ortodonti</option>
                      <option value="Pedodonti">Pedodonti</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                    Uygulanacak Tedavi Tanımı & Şablon
                  </label>
                  <input
                    type="text"
                    value={newTreatmentType}
                    onChange={(e) => setNewTreatmentType(e.target.value)}
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2 text-sm text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                      Sorumlu Hekim
                    </label>
                    <StaffSelect value={newDentistId} onChange={setNewDentistId} className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2 text-sm text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800" />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                      Risk Seviyesi
                    </label>
                    <select
                      value={newRiskLevel}
                      onChange={(e) =>
                        setNewRiskLevel(e.target.value as ConsentForm["riskLevel"])
                      }
                      className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2 text-sm text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                    >
                      <option value="Düşük Risk">Düşük Risk</option>
                      <option value="Standart Risk">Standart Risk</option>
                      <option value="Yüksek Risk">Yüksek Risk</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-text-secondary mb-1">
                    Özel Risk Notları & Anamnez Uyarısı
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Hastaya özel aktarılan riskler veya ilave rıza notları..."
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white p-3 text-sm text-text-primary focus:outline-hidden focus:ring-2 focus:ring-green-800"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-neutral-border pt-4">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-sm font-medium text-text-secondary hover:bg-neutral-soft"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-2 rounded-xl bg-green-800 hover:bg-green-700 px-5 py-2 text-sm font-medium text-white shadow-xs"
                  >
                    <Plus className="h-4 w-4" />
                    Formu Başlat & Kaydet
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
