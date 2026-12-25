"use client";

import Link from "next/link";
import { ArrowRight, FileCheck2, FileText, GraduationCap, HandMetal, Printer, Sparkles, type LucideIcon } from "lucide-react";
import { ConsentDocument } from "@/components/documents/ConsentDocument";
import { GenericDocument } from "@/components/documents/GenericDocument";
import { useModal, type PrintDocument, type PrintDocumentData } from "@/components/modals/ModalContext";
import { ASSISTANT_PROTOCOLS, protocolPrintData, type AssistantProtocol } from "@/lib/assistant-protocols";
import { EDUCATION_GUIDES, guidePrintData, type EducationGuide } from "@/lib/education-guides";
import { useClinicSettings } from "@/lib/settings-client";

interface Section {
  title: string;
  href: string;
  icon: LucideIcon;
  items: { title: string; print: () => PrintDocument }[];
}

/** Blank consent forms; `treatment` is what gets printed as the planned treatment. */
const BLANK_CONSENTS: { title: string; treatment?: string }[] = [
  { title: "Genel Bilgilendirme ve Genel Onam Formu" },
  { title: "Botulinum Toksin (Tip A) Tedavisi Onam Formu", treatment: "Botulinum Toksin (Tip A) Tedavisi" },
  { title: "Endodontik Tedavi Onam Formu", treatment: "Kanal Tedavisi" },
  { title: "Ortodontik Tedaviler İçin Hasta Bilgilendirme ve Onam Formu", treatment: "Ortodontik Tedavi" },
  { title: "İmplant Uygulaması İçin Hasta Bilgilendirme ve Onam Formu", treatment: "İmplant Uygulaması" },
  { title: "Diş Beyazlatma Onam Formu", treatment: "Diş Beyazlatma" },
];

const leaflet = (data: Omit<PrintDocumentData, "isOpen">): PrintDocument => ({
  title: data.title,
  content: <GenericDocument data={{ ...data, isOpen: true }} />,
});

const sections = (guides: EducationGuide[], protocols: AssistantProtocol[]): Section[] => [
  {
    title: "Boş Onam Formları",
    href: "/onam-formlari",
    icon: FileCheck2,
    items: BLANK_CONSENTS.map(({ title, treatment }) => ({
      title,
      print: () => ({ title, content: <ConsentDocument treatment={treatment} /> }),
    })),
  },
  {
    title: "Hasta Eğitimi",
    href: "/hasta-egitimi",
    icon: GraduationCap,
    items: [...guides, ...EDUCATION_GUIDES].map((guide) => ({ title: guide.title, print: () => leaflet(guidePrintData(guide)) })),
  },
  {
    title: "Dr.DENTES Eğitimi",
    href: "/dr-dentes",
    icon: Sparkles,
    items: [...protocols, ...ASSISTANT_PROTOCOLS].map((p) => ({ title: p.title, print: () => leaflet(protocolPrintData(p)) })),
  },
];

/** Documents that need no patient record: blank forms, patient leaflets and staff protocols. */
export function ReadyContent() {
  const { openPrintDocument } = useModal();
  const { settings } = useClinicSettings();
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-text-primary">Hazır Formlar ve Eğitim İçerikleri</h2>
        <Link href="/isaret-dili" className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-500 hover:underline dark:text-status-success-text">
          <HandMetal className="h-3.5 w-3.5" />
          Hasta İşaret Dili Rehberi
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {sections(settings?.guides ?? [], settings?.protocols ?? []).map(({ title, href, icon: Icon, items }) => (
          <div key={title} className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 border-b border-neutral-border pb-3">
              <h3 className="flex items-center gap-2.5 text-sm font-semibold text-text-primary">
                <Icon className="h-4 w-4 text-green-500 dark:text-status-success-text" />
                {title}
              </h3>
              <Link href={href} className="inline-flex items-center gap-1 text-xs font-semibold text-green-500 hover:underline dark:text-status-success-text">
                Sayfaya Git <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <ul className="mt-2">
              {items.map((item, index) => (
                <li key={`${title}-${index}`}>
                  <button
                    type="button"
                    title={item.title}
                    onClick={() => openPrintDocument(item.print())}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2.5 text-left text-xs text-text-body transition-colors hover:bg-neutral-soft hover:text-text-primary"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0 text-text-icon-muted" />
                    <span className="min-w-0 flex-1 truncate">{item.title}</span>
                    <Printer className="h-3.5 w-3.5 shrink-0 text-text-icon-muted" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
