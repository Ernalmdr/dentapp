"use client";

import Link from "next/link";
import { HandMetal, Printer } from "lucide-react";
import { ConsentDocument } from "@/components/documents/ConsentDocument";
import { GenericDocument } from "@/components/documents/GenericDocument";
import { textLink } from "@/components/ui/button-styles";
import { useModal, type PrintDocument, type PrintDocumentData } from "@/components/modals/ModalContext";
import { ASSISTANT_PROTOCOLS, protocolPrintData, type AssistantProtocol } from "@/lib/assistant-protocols";
import { EDUCATION_GUIDES, guidePrintData, type EducationGuide } from "@/lib/education-guides";
import { useClinicSettings } from "@/lib/settings-client";
import { cn } from "@/lib/utils";

interface Section {
  title: string;
  href: string;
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
    items: BLANK_CONSENTS.map(({ title, treatment }) => ({
      title,
      print: () => ({ title, content: <ConsentDocument treatment={treatment} /> }),
    })),
  },
  {
    title: "Hasta Eğitimi",
    href: "/hasta-egitimi",
    items: [...guides, ...EDUCATION_GUIDES].map((guide) => ({ title: guide.title, print: () => leaflet(guidePrintData(guide)) })),
  },
  {
    title: "Dr.DENTES Eğitimi",
    href: "/dr-dentes",
    items: [...protocols, ...ASSISTANT_PROTOCOLS].map((p) => ({ title: p.title, print: () => leaflet(protocolPrintData(p)) })),
  },
];

/** Documents that need no patient record: blank forms, patient leaflets and staff protocols. */
export function ReadyContent() {
  const { openPrintDocument } = useModal();
  const { settings } = useClinicSettings();
  return (
    <section className="space-y-5 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-2xl text-text-primary sm:text-[28px]">Hazır Formlar ve Eğitim İçerikleri</h2>
        <Link href="/isaret-dili" className={cn(textLink, "inline-flex items-center gap-1.5 text-[13px]")}>
          <HandMetal className="h-3.5 w-3.5" />
          Hasta İşaret Dili Rehberi
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-x-12 gap-y-9 lg:grid-cols-3">
        {sections(settings?.guides ?? [], settings?.protocols ?? []).map(({ title, href, items }) => (
          <div key={title}>
            <div className="flex items-center justify-between gap-2 border-b border-neutral-border-strong pb-2.5">
              <h3 className="text-[15px] font-semibold text-text-primary">{title}</h3>
              <Link href={href} className={cn(textLink, "shrink-0 text-[13px]")}>
                Sayfaya Git
              </Link>
            </div>
            <ul className="divide-y divide-neutral-border">
              {items.map((item, index) => (
                <li key={`${title}-${index}`}>
                  <button
                    type="button"
                    title={item.title}
                    onClick={() => openPrintDocument(item.print())}
                    className="flex w-full cursor-pointer items-center gap-2.5 py-2.5 text-left text-sm text-text-body transition-colors hover:text-text-primary"
                  >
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
