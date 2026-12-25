"use client";

import React from "react";
import Link from "next/link";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import { usePathname, useParams, useRouter } from "next/navigation";
import {
  Users,
  FileText,
  Wallet,
  Receipt,
  Pill,
  Pencil,
  Calendar,
  ClipboardList,
  UserX,
  ClipboardPlus,
  Copy,
  Printer,
  Send,
  Trash2,
} from "lucide-react";
import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import { deletePatient, toAppointmentPatient, usePatient } from "@/lib/patients-client";
import { PatientRiskBadge } from "@/legacy-phone/components/anamnesis/RiskBadge";
import { AnamnesisProvider, useAnamnesis } from "@/lib/anamnesis-client";
import { CurrentPatientContext } from "@/lib/current-patient";
import { useScrollToActive } from "@/lib/use-scroll-to-active";
import { cn, formatPhone } from "@/lib/utils";
import { useModal } from "@/components/modals/ModalContext";
import { PatientCardDocument } from "@/components/documents/PatientCardDocument";
import ActionMenu, { type MenuAction } from "@/components/ui/ActionMenu";
import StatusBadge from "@/components/ui/StatusBadge";
import StatusPage from "@/legacy-phone/components/ui/StatusPage";
import { PageSkeleton } from "@/legacy-phone/components/ui/Skeleton";
import { primaryButton } from "@/components/ui/button-styles";
import LoadState from "@/legacy-phone/components/ui/LoadState";

// Simple custom tooth icon for the Oral tab
function ToothIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 3C4.5 3 3 5 3 8c0 3.5 1.5 6.5 2.5 10.5.5 2 1.5 3.5 3 3.5 1.2 0 1.8-.8 2.5-2.5.5-1.2 1-1.5 2-1.5s1.5.3 2 1.5c.7 1.7 1.3 2.5 2.5 2.5 1.5 0 2.5-1.5 3-3.5 1-4 2.5-7 2.5-10.5 0-3-1.5-5-4-5-2 0-3.5 1.2-4.5 1.2C10.5 4.2 9 3 7 3z" />
    </svg>
  );
}

function PatientLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const patientId = params?.id as string;
  const { patient, status, notFound } = usePatient(patientId);

  if (!patient) {
    // Children still render (pages show their own loading state via PatientGate),
    // so the segment is never dropped from the tree.
    return (
      <CurrentPatientContext.Provider value={null}>
        {!notFound ? (
          <LoadState {...status} title="Hasta Kaydı Yüklenemedi" size="page" skeleton={<PageSkeleton />} />
        ) : (
          <StatusPage
            icon={UserX}
            code="404"
            title="Hasta Kaydı Bulunamadı"
            description="Bu hasta kaydı silinmiş ya da bağlantı hatalı olabilir."
          >
            <Link href="/hastalar" className={primaryButton}>
              Hasta Listesine Dön
            </Link>
          </StatusPage>
        )}
        <div hidden>{children}</div>
      </CurrentPatientContext.Provider>
    );
  }
  return (
    <AnamnesisProvider key={patientId} patientId={patientId}>
      <PatientLayoutLoaded patientId={patientId} patient={patient}>
        {children}
      </PatientLayoutLoaded>
    </AnamnesisProvider>
  );
}

function PatientLayoutLoaded({
  children,
  patientId,
  patient,
}: {
  children: React.ReactNode;
  patientId: string;
  patient: NonNullable<ReturnType<typeof usePatient>["patient"]>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { openAppointmentModal, openPrintDocument, openReportModal, openSmsModal, confirm, showToast } = useModal();
  const tabsRef = useScrollToActive<HTMLDivElement>(pathname);
  const name = `${patient.firstName} ${patient.lastName}`;

  const copyNumber = () =>
    navigator.clipboard.writeText(patient.hsNo).then(
      () => showToast(`Hasta numarası kopyalandı: ${patient.hsNo}`, "success"),
      () => showToast("Hasta numarası kopyalanamadı.", "error"),
    );
  const remove = async () => {
    const ok = await confirm({
      title: "Hasta Silinsin mi?",
      description: `${name} kaydı; randevuları, tedavileri, ödemeleri, notları ve görüntüleriyle birlikte silinir. Bu işlem geri alınamaz.`,
      confirmLabel: "Hastayı Sil",
    });
    if (!ok) return;
    try {
      await deletePatient(patient.id);
      showToast("Hasta kaydı silindi.", "info");
      router.push("/hastalar");
    } catch (err) {
      showToast(`Silinemedi: ${(err as Error).message}`, "error");
    }
  };
  const actions: MenuAction[] = [
    { label: "Hasta No Kopyala", icon: Copy, onSelect: copyNumber },
    {
      label: "Hasta Kartını Yazdır",
      icon: Printer,
      onSelect: () => openPrintDocument({ title: "Hasta Klinik Kartı", content: <PatientCardDocument patient={patient} /> }),
    },
    { label: "İstirahat Raporu", icon: ClipboardPlus, onSelect: () => openReportModal(patient.id, name, patient.tcNo) },
    ...(SHOW_SIMULATIONS ? [{ label: "SMS Gönder", icon: Send, onSelect: () => openSmsModal(name, patient.phone) }] : []),
    { label: "Hastayı Sil", icon: Trash2, onSelect: remove, danger: true },
  ];
  const canSeeAnamnesis = useAnamnesis().status !== "forbidden";

  const tabs = [
    {
      name: "Hasta Bilgileri",
      href: `/hastalar/${patientId}`,
      exact: true,
      icon: Users,
    },
    ...(canSeeAnamnesis ? [{ name: "Anamnez", href: `/hastalar/${patientId}/anamnez`, exact: false, icon: ClipboardList }] : []),
    {
      name: "Oral (Ağız)",
      href: `/hastalar/${patientId}/oral`,
      exact: false,
      icon: ToothIcon,
    },
    {
      name: "Not ve Görüntü",
      href: `/hastalar/${patientId}/not-goruntu`,
      exact: false,
      icon: FileText,
    },
    {
      name: "Hesap",
      href: `/hastalar/${patientId}/hesap`,
      exact: false,
      icon: Wallet,
    },
    {
      name: "Fatura",
      href: `/hastalar/${patientId}/fatura`,
      exact: false,
      icon: Receipt,
    },
    {
      name: "Reçete",
      href: `/hastalar/${patientId}/recete`,
      exact: false,
      icon: Pill,
    },
  ];

  const currentTab = tabs.find((t) =>
    t.exact
      ? pathname === t.href || pathname === `${t.href}/`
      : pathname.startsWith(t.href)
  );

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs
          items={[{ label: "Ana Sayfa", href: "/" }, { label: "Hastalar", href: "/hastalar" }, { label: currentTab?.name || "Hasta Kartı" }]}
        />
      </div>

      {/* ============================================================ */}
      {/* Patient Header Card */}
      {/* ============================================================ */}
      <div className="relative overflow-hidden rounded-[20px] border border-neutral-border bg-neutral-surface p-6 shadow-xs">
        {/* Subtle decorative tooth outline in background */}
        <div className="pointer-events-none absolute -bottom-8 -right-4 top-0 flex w-72 select-none items-center justify-end overflow-hidden pr-6 opacity-[0.04]">
          <svg
            viewBox="0 0 200 220"
            className="h-56 w-56 fill-current text-green-800 dark:text-status-success-text"
          >
            <path d="M50,15 C25,15 10,38 10,70 C10,95 20,125 35,160 C42,178 52,195 62,205 C70,212 78,206 82,192 C88,172 92,152 98,135 C100,130 104,130 106,135 C112,152 116,172 122,192 C126,206 134,212 142,205 C152,195 162,178 169,160 C184,125 194,95 194,70 C194,38 179,15 154,15 C132,15 116,28 102,28 C88,28 72,15 50,15 Z" />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          {/* Left: Avatar + Name + Info Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
            <div
              aria-hidden
              className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full border border-neutral-border-strong bg-neutral-border font-serif text-2xl text-text-secondary dark:border-neutral-border"
            >
              {(patient.firstName.charAt(0) + patient.lastName.charAt(0)).toLocaleUpperCase("tr-TR")}
            </div>

            {/* Patient Name & Details */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl sm:text-3xl lg:text-[40px] font-serif leading-tight sm:leading-[44px] text-text-primary tracking-tight">
                  {patient.firstName} {patient.lastName}
                </h1>
                <StatusBadge status={patient.status} size="md" />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-sm font-medium text-text-secondary">
                <span className="text-text-body">{patient.hsNo}</span>
                <span className="text-neutral-border-strong">|</span>
                <span>{patient.age} Yaş</span>
                <span className="text-neutral-border-strong">|</span>
                <span>{patient.gender}</span>
                <span className="text-neutral-border-strong">|</span>
                <span className="whitespace-nowrap">{formatPhone(patient.phone)}</span>
              </div>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex w-full sm:w-auto items-center gap-2 sm:gap-2.5">
            {/* The form is the Hasta Bilgileri tab itself, so the link shows on the other tabs only. */}
            {pathname !== `/hastalar/${patientId}` && (
              <Link
                href={`/hastalar/${patientId}`}
                className="flex w-full sm:w-auto justify-center items-center gap-2 whitespace-nowrap rounded-xl border border-neutral-border bg-neutral-white px-3 py-2.5 sm:px-4 text-sm font-medium text-text-primary shadow-2xs transition-colors hover:bg-neutral-bg"
              >
                <Pencil className="h-4 w-4 text-text-secondary" />
                <span>Düzenle</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => openAppointmentModal({ patient: toAppointmentPatient(patient) })}
              className="flex w-full sm:w-auto justify-center items-center gap-2 whitespace-nowrap rounded-xl bg-green-800 px-3 py-2.5 sm:px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-green-700 cursor-pointer"
            >
              <Calendar className="h-4 w-4 text-white" />
              <span>Yeni Randevu</span>
            </button>

            <ActionMenu
              actions={actions}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-border bg-neutral-white shadow-2xs hover:bg-neutral-bg"
            />
          </div>
        </div>

        <div className="relative z-10 mt-4 empty:hidden">
          <PatientRiskBadge patientId={patientId} gender={patient.gender} />
        </div>
      </div>

      {/* ============================================================ */}
      {/* Alt Sekmeler (Tabs) */}
      {/* ============================================================ */}
      <div ref={tabsRef} className="flex overflow-x-auto pb-1 scrollbar-none">
        <div className="flex gap-2">
          {tabs.map((tab) => {
            const isActive = tab.exact
              ? pathname === tab.href || pathname === `${tab.href}/`
              : pathname.startsWith(tab.href);
            const Icon = tab.icon;

            return (
              <Link
                key={tab.name}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-[48px] items-center gap-2.5 rounded-[14px] px-5 text-sm font-medium transition-all duration-200 whitespace-nowrap",
                  isActive
                    ? "bg-green-800 border border-green-800 text-white shadow-xs"
                    : "bg-neutral-white/70 hover:bg-neutral-white text-text-primary border border-neutral-border dark:bg-neutral-white"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-white" : "text-text-secondary"
                  )}
                />
                <span>{tab.name}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ============================================================ */}
      {/* Tab Content */}
      {/* ============================================================ */}
      <CurrentPatientContext.Provider value={patient}>
        <div>{children}</div>
      </CurrentPatientContext.Provider>
    </div>
  );
}

export default function PatientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <React.Suspense fallback={<PageSkeleton />}>
      <PatientLayoutContent>{children}</PatientLayoutContent>
    </React.Suspense>
  );
}
