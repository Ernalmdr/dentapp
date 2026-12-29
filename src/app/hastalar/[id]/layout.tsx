"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import { usePathname, useParams, useRouter } from "next/navigation";
import {
  Pencil,
  Calendar,
  UserX,
  ClipboardPlus,
  Copy,
  MessageSquare,
  Printer,
  QrCode,
  Send,
  Trash2,
} from "lucide-react";
import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import { deletePatient, toAppointmentPatient, usePatient } from "@/lib/patients-client";
import { Divided, PatientRiskBadge } from "@/components/anamnesis/RiskBadge";
import HealthFormLinkModal from "@/components/anamnesis/HealthFormLinkModal";
import { AnamnesisProvider, useAnamnesis } from "@/lib/anamnesis-client";
import { CurrentPatientContext } from "@/lib/current-patient";
import { useHealthFormSms } from "@/lib/use-health-form-sms";
import { useScrollToActive } from "@/lib/use-scroll-to-active";
import { cn, formatPhone } from "@/lib/utils";
import { useModal } from "@/components/modals/ModalContext";
import { PatientCardDocument } from "@/components/documents/PatientCardDocument";
import ActionMenu, { type MenuAction } from "@/components/ui/ActionMenu";
import StatusBadge from "@/components/ui/StatusBadge";
import StatusPage from "@/components/ui/StatusPage";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { outlineButton, primaryButton } from "@/components/ui/button-styles";
import LoadState from "@/components/ui/LoadState";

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

  const [healthFormQr, setHealthFormQr] = useState(false);
  const sendHealthForm = useHealthFormSms(patient);
  const copyNumber = () =>
    navigator.clipboard.writeText(patient.hsNo).then(
      () => showToast(`Hasta numarası kopyalandı: ${patient.hsNo}`, "success"),
      () => showToast("Hasta numarası kopyalanamadı.", "error"),
    );
  const remove = async () => {
    const ok = await confirm({
      title: "Hasta Silinsin mi?",
      record: { name, detail: `Protokol ${patient.hsNo}` },
      description: "Hasta kaydı; randevuları, tedavileri, ödemeleri, notları ve görüntüleriyle birlikte silinir.",
      irreversible: true,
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
    { label: "Sağlık Formunu SMS ile Gönder", icon: MessageSquare, onSelect: sendHealthForm },
    { label: "Sağlık Formu Karekodu", icon: QrCode, onSelect: () => setHealthFormQr(true) },
    ...(SHOW_SIMULATIONS ? [{ label: "SMS Gönder", icon: Send, onSelect: () => openSmsModal(name, patient.phone) }] : []),
    { label: "Hastayı Sil", icon: Trash2, onSelect: remove, danger: true },
  ];
  const { status: anamnesisStatus, reload: reloadAnamnesis } = useAnamnesis();
  const canSeeAnamnesis = anamnesisStatus !== "forbidden";
  const closeHealthFormQr = useCallback(() => {
    setHealthFormQr(false);
    // The patient may have sent the form while the code was on screen.
    if (canSeeAnamnesis) reloadAnamnesis();
  }, [canSeeAnamnesis, reloadAnamnesis]);

  const tabs = [
    {
      name: "Hasta Bilgileri",
      href: `/hastalar/${patientId}`,
      exact: true,
    },
    ...(canSeeAnamnesis ? [{ name: "Anamnez", href: `/hastalar/${patientId}/anamnez`, exact: false }] : []),
    {
      name: "Oral (Ağız)",
      href: `/hastalar/${patientId}/oral`,
      exact: false,
    },
    {
      name: "Not ve Görüntü",
      href: `/hastalar/${patientId}/not-goruntu`,
      exact: false,
    },
    {
      name: "Belgeler",
      href: `/hastalar/${patientId}/belgeler`,
      exact: false,
    },
    {
      name: "Hesap",
      href: `/hastalar/${patientId}/hesap`,
      exact: false,
    },
    {
      name: "Fatura",
      href: `/hastalar/${patientId}/fatura`,
      exact: false,
    },
    {
      name: "Reçete",
      href: `/hastalar/${patientId}/recete`,
      exact: false,
    },
  ];

  const currentTab = tabs.find((t) =>
    t.exact
      ? pathname === t.href || pathname === `${t.href}/`
      : pathname.startsWith(t.href)
  );

  return (
    <div className="space-y-6">
      {healthFormQr && <HealthFormLinkModal patientId={patientId} onClose={closeHealthFormQr} />}
      <div>
        <Breadcrumbs
          items={[{ label: "Ana Sayfa", href: "/" }, { label: "Hastalar", href: "/hastalar" }, { label: currentTab?.name || "Hasta Kartı" }]}
        />
      </div>

      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-3xl leading-[1.1] tracking-tight text-text-primary md:text-4xl lg:text-[44px]">{name}</h1>
            <StatusBadge status={patient.status} size="md" />
          </div>
          <p className="mt-2.5 text-sm text-text-secondary">
            <Divided items={[patient.hsNo, patient.age !== undefined ? `${patient.age} Yaş` : "", patient.gender ?? "", formatPhone(patient.phone)].filter(Boolean)} />
          </p>
        </div>

        <div className="flex flex-col gap-3 lg:items-end">
          <div className="flex items-center gap-2.5">
            {/* The form is the Hasta Bilgileri tab itself, so the link shows on the other tabs only. */}
            {pathname !== `/hastalar/${patientId}` && (
              <Link href={`/hastalar/${patientId}`} className={cn(outlineButton, "flex-1 whitespace-nowrap")}>
                <Pencil className="h-4 w-4 text-text-secondary" />
                Düzenle
              </Link>
            )}
            <button type="button" onClick={() => openAppointmentModal({ patient: toAppointmentPatient(patient) })} className={cn(primaryButton, "h-10 flex-1 whitespace-nowrap")}>
              <Calendar className="h-4 w-4" />
              Yeni Randevu
            </button>
            <ActionMenu actions={actions} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-border bg-neutral-surface hover:bg-neutral-soft" />
          </div>
          <PatientRiskBadge patientId={patientId} gender={patient.gender} />
        </div>
      </div>

      <div ref={tabsRef} className="overflow-x-auto scrollbar-none">
        <nav aria-label="Hasta sekmeleri" className="flex w-max min-w-full gap-6 border-b border-neutral-border-strong">
          {tabs.map((tab) => {
            const isActive = tab === currentTab;
            return (
              <Link
                key={tab.name}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap border-b-2 py-2.5 text-sm transition-colors",
                  isActive ? "border-green-800 font-semibold text-text-primary dark:border-green-400" : "border-transparent font-medium text-text-secondary hover:text-text-primary",
                )}
              >
                {tab.name}
              </Link>
            );
          })}
        </nav>
      </div>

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
