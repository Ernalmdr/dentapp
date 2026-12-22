"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  FileCheck2,
  FileText,
  GraduationCap,
  HandMetal,
  LayoutGrid,
  List as ListIcon,
  Printer,
  ScrollText,
  Search,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { ConsentDocument } from "@/components/documents/ConsentDocument";
import { GenericDocument } from "@/components/documents/GenericDocument";
import { useModal, type PrintDocument, type PrintDocumentData } from "@/components/modals/ModalContext";
import { ASSISTANT_PROTOCOLS, protocolPrintData } from "@/lib/assistant-protocols";
import { EDUCATION_GUIDES, guidePrintData } from "@/lib/education-guides";
import { cn } from "@/lib/utils";

type SectionId = "onam" | "egitim" | "drdentes" | "isaret" | "sozlesme";

interface DocItem {
  id: string;
  title: string;
  /** What a click opens: a printable document, or the page the document lives on. */
  open: { print: () => PrintDocument } | { href: string };
}

interface DocSection {
  id: SectionId;
  title: string;
  href: string;
  icon: LucideIcon;
  items: DocItem[];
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

const SECTIONS: DocSection[] = [
  {
    id: "onam",
    title: "Onam Formları",
    href: "/onam-formlari",
    icon: FileCheck2,
    items: BLANK_CONSENTS.map(({ title, treatment }) => ({
      id: title,
      title,
      open: { print: () => ({ title, content: <ConsentDocument treatment={treatment} /> }) },
    })),
  },
  {
    id: "egitim",
    title: "Hasta Eğitimi",
    href: "/hasta-egitimi",
    icon: GraduationCap,
    items: EDUCATION_GUIDES.map((guide) => ({ id: guide.id, title: guide.title, open: { print: () => leaflet(guidePrintData(guide)) } })),
  },
  {
    id: "drdentes",
    title: "Dr.DENTES Eğitimi",
    href: "/dr-dentes",
    icon: Sparkles,
    items: ASSISTANT_PROTOCOLS.map((p) => ({ id: p.id, title: p.title, open: { print: () => leaflet(protocolPrintData(p)) } })),
  },
  {
    id: "isaret",
    title: "Hasta İşaret Dili",
    href: "/isaret-dili",
    icon: HandMetal,
    items: [{ id: "i1", title: "Hasta İşaret Dili Rehberi", open: { href: "/isaret-dili" } }],
  },
  {
    id: "sozlesme",
    title: "Sözleşme",
    href: "/sozlesme",
    icon: ScrollText,
    items: [
      { id: "s1", title: "Hasta Sözleşmeleri", open: { href: "/sozlesme" } },
      { id: "s2", title: "DentaSphere Kullanım Koşulları", open: { href: "/kullanim-kosullari" } },
    ],
  },
];

const CATEGORIES = [
  { id: "all", label: "Tümü", count: SECTIONS.reduce((sum, s) => sum + s.items.length, 0) },
  ...SECTIONS.map((s) => ({ id: s.id, label: s.title, count: s.items.length })),
];

export default function BelgelerPage() {
  const { openPrintDocument } = useModal();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"az" | "za">("az");
  const [viewMode, setViewMode] = useState<"card" | "list">("card");

  // Filter sections and items
  const filteredSections = useMemo(() => {
    return SECTIONS
      .filter((sec) => selectedCategory === "all" || sec.id === selectedCategory)
      .map((sec) => {
        let items = sec.items.filter((item) =>
          item.title.toLocaleLowerCase("tr").includes(searchQuery.toLocaleLowerCase("tr").trim())
        );
        if (sortOrder === "az") {
          items = [...items].sort((a, b) => a.title.localeCompare(b.title, "tr"));
        } else {
          items = [...items].sort((a, b) => b.title.localeCompare(a.title, "tr"));
        }
        return { ...sec, items };
      })
      .filter((sec) => sec.items.length > 0);
  }, [selectedCategory, searchQuery, sortOrder]);

  const openItem = ({ open }: DocItem) => ("print" in open ? openPrintDocument(open.print()) : router.push(open.href));

  return (
    <div className="flex flex-col gap-6 max-w-[1500px] mx-auto w-full">
      {/* ── Figma Header Section (node-id: 7:6202, 7:6203) ── */}
      <div className="relative flex flex-col md:flex-row md:items-center justify-between pb-2 pt-1 overflow-hidden">
        <div>
          <h1
            className="text-4xl lg:text-[52px] leading-[1.05] tracking-tight font-serif text-text-primary"
          >
            Belgeler
          </h1>
          <p
            className="mt-2 text-[15px] font-normal leading-[21px] text-text-secondary"
          >
            Klinik belgelerinizi, onam formlarını, eğitim materyallerini ve sözleşmeleri görüntüleyin ve yönetin.
          </p>

          {/* Hızlı Alt Sayfa Bağlantıları */}
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider mr-1">
              Bölümler:
            </span>
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              return (
                <Link
                  key={sec.id}
                  href={sec.href}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-white border border-neutral-border text-xs font-medium text-text-primary hover:border-green-800 hover:text-green-800 dark:hover:text-status-success-text hover:bg-highlight-price-bg/40 transition-all shadow-2xs dark:hover:border-green-500 dark:hover:bg-highlight-price-bg"
                >
                  <Icon className="size-3.5 text-green-800 dark:text-status-success-text" />
                  <span>{sec.title}</span>
                  <ArrowRight className="size-3 text-text-secondary" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Figma Nav - Belge Kategorileri (node-id: 7:6204) ── */}
      <div className="flex flex-wrap items-center gap-2.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                "flex items-center gap-2 h-12 px-4 rounded-[14px] text-[14px] font-medium transition-all cursor-pointer whitespace-nowrap",
                isSelected
                  ? "bg-green-800 text-white shadow-xs"
                  : "bg-neutral-white/80 hover:bg-neutral-white text-text-primary border border-neutral-border dark:bg-neutral-white"
              )}
            >
              <span>{cat.label}</span>
              <span
                className={cn(
                  "text-[12px] px-1.5 py-0.5 rounded-full font-semibold",
                  isSelected
                    ? "bg-green-600 text-sidebar-img-hl"
                    : "bg-neutral-track text-text-secondary"
                )}
              >
                ({cat.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Figma Controls Bar (Search, Sorting, View Switcher) ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {/* Search Bar matching Figma Label node: 7:6000 */}
        <div
          className="flex items-center gap-3 h-[46px] px-4 rounded-[12px] bg-neutral-white border border-neutral-border flex-1 min-w-[280px] max-w-xl shadow-2xs"
        >
          <Search className="h-[18px] w-[18px] shrink-0 text-text-placeholder" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Belge ara..."
            className="w-full bg-transparent text-[14px] text-text-primary placeholder:text-text-placeholder outline-none dark:placeholder-text-placeholder"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="text-text-placeholder hover:text-text-primary"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Right Controls: Sort & View Switcher */}
        <div className="flex items-center gap-3">
          {/* Sort Button listbox matching Figma node: 7:5983 */}
          <button
            type="button"
            onClick={() => setSortOrder(sortOrder === "az" ? "za" : "az")}
            className="flex items-center gap-2 h-[46px] px-4 rounded-[12px] bg-neutral-white border border-neutral-border text-[14px] font-medium text-text-primary hover:bg-neutral-surface transition-colors shadow-2xs cursor-pointer"
          >
            <span>{sortOrder === "az" ? "A'dan Z'ye" : "Z'den A'ya"}</span>
            <ChevronDown className="h-4 w-4 text-text-secondary" />
          </button>

          {/* View Switcher matching Figma node: 7:5987 */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode("card")}
              className={cn(
                "size-[46px] rounded-[12px] flex items-center justify-center transition-all cursor-pointer shadow-2xs",
                viewMode === "card"
                  ? "bg-green-800 text-white border border-green-800"
                  : "bg-neutral-white text-text-primary border border-neutral-border hover:bg-neutral-surface"
              )}
              title="Kart görünümü"
            >
              <LayoutGrid className="size-[19px]" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "size-[46px] rounded-[12px] flex items-center justify-center transition-all cursor-pointer shadow-2xs",
                viewMode === "list"
                  ? "bg-green-800 text-white border border-green-800"
                  : "bg-neutral-white text-text-primary border border-neutral-border hover:bg-neutral-surface"
              )}
              title="Liste görünümü"
            >
              <ListIcon className="size-[19px]" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Figma Exact Sections Layout ── */}
      {viewMode === "card" ? (
        <div className="space-y-6">
          {/* Top Row: 3 Primary Cards (Onam Formları, Hasta Eğitimi, Dr.DENTES Eğitimi) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {filteredSections
              .filter((s) => ["onam", "egitim", "drdentes"].includes(s.id))
              .map((section) => {
                const Icon = section.icon;

                return (
                  <div
                    key={section.id}
                    className="flex flex-col rounded-[20px] p-5 shadow-xs transition-all hover:shadow-md bg-neutral-surface border border-neutral-border"
                  >
                    {/* Section Header with Direct Link Arrow */}
                    <div className="flex items-center justify-between pb-4 border-b border-neutral-border/60 dark:border-neutral-border">
                      <Link
                        href={section.href}
                        className="flex items-center gap-2.5 group"
                      >
                        <div
                          className="flex size-[34px] items-center justify-center rounded-xl shrink-0 bg-neutral-track"
                        >
                          <Icon className="size-4 text-green-800 dark:text-status-success-text" />
                        </div>
                        <h2 className="text-[20px] font-serif text-text-primary group-hover:text-green-500 transition-colors dark:group-hover:text-status-success-text">
                          {section.title} ({section.items.length})
                        </h2>
                      </Link>

                      <Link
                        href={section.href}
                        className="flex size-8 items-center justify-center rounded-full hover:bg-neutral-soft transition-colors text-text-secondary hover:text-text-primary"
                        title={`${section.title} sayfasına git`}
                      >
                        <ArrowRight className="size-4" />
                      </Link>
                    </div>

                    {/* Section Items List */}
                    <div className="mt-4 space-y-2 flex-1">
                      {section.items.map((item) => (
                        <div
                          key={item.id}
                          title={item.title}
                          onClick={() => openItem(item)}
                          className="flex items-center justify-between h-[56px] px-3.5 rounded-[10px] bg-neutral-white border border-neutral-border hover:border-green-800 hover:bg-highlight-price-bg/40 transition-all cursor-pointer group shadow-2xs dark:hover:border-green-500 dark:hover:bg-highlight-price-bg"
                        >
                          <div className="flex items-center gap-3 min-w-0 pr-2">
                            <FileText className="size-4 text-text-placeholder group-hover:text-green-800 shrink-0 transition-colors dark:group-hover:text-status-success-text" />
                            <span className="text-[13.5px] font-normal text-text-primary group-hover:font-medium truncate leading-tight">
                              {item.title}
                            </span>
                          </div>
                          <div className="size-4 text-neutral-border-strong group-hover:text-green-800 shrink-0 transition-colors dark:group-hover:text-status-success-text">
                            <ArrowRight className="size-4" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Bottom Row: 2 Secondary Cards (Hasta İşaret Dili, Sözleşme) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredSections
              .filter((s) => ["isaret", "sozlesme"].includes(s.id))
              .map((section) => {
                const Icon = section.icon;

                return (
                  <div
                    key={section.id}
                    className="flex flex-col rounded-[20px] p-5 shadow-xs transition-all hover:shadow-md bg-neutral-surface border border-neutral-border"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between pb-3.5 border-b border-neutral-border/60 dark:border-neutral-border">
                      <Link
                        href={section.href}
                        className="flex items-center gap-2.5 group"
                      >
                        <div
                          className="flex size-[34px] items-center justify-center rounded-xl shrink-0 bg-neutral-track"
                        >
                          <Icon className="size-4 text-green-800 dark:text-status-success-text" />
                        </div>
                        <h2 className="text-[20px] font-serif text-text-primary group-hover:text-green-500 transition-colors dark:group-hover:text-status-success-text">
                          {section.title} ({section.items.length})
                        </h2>
                      </Link>

                      <Link
                        href={section.href}
                        className="flex size-8 items-center justify-center rounded-full hover:bg-neutral-soft transition-colors text-text-secondary hover:text-text-primary"
                        title={`${section.title} sayfasına git`}
                      >
                        <ArrowRight className="size-4" />
                      </Link>
                    </div>

                    {/* Items List */}
                    <div className="mt-3.5 space-y-2">
                      {section.items.map((item) => (
                        <div
                          key={item.id}
                          title={item.title}
                          onClick={() => openItem(item)}
                          className="flex items-center justify-between h-[56px] px-3.5 rounded-[10px] bg-neutral-white border border-neutral-border hover:border-green-800 hover:bg-highlight-price-bg/40 transition-all cursor-pointer group shadow-2xs dark:hover:border-green-500 dark:hover:bg-highlight-price-bg"
                        >
                          <div className="flex items-center gap-3 min-w-0 pr-2">
                            <FileText className="size-4 text-text-placeholder group-hover:text-green-800 shrink-0 transition-colors dark:group-hover:text-status-success-text" />
                            <span className="text-[13.5px] font-normal text-text-primary group-hover:font-medium truncate leading-tight">
                              {item.title}
                            </span>
                          </div>
                          <div className="size-4 text-neutral-border-strong group-hover:text-green-800 shrink-0 transition-colors dark:group-hover:text-status-success-text">
                            <ArrowRight className="size-4" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      ) : (
        /* ── Full List View Mode ── */
        <div
          className="rounded-[20px] p-5 shadow-xs bg-neutral-surface border border-neutral-border"
        >
          <div className="space-y-3">
            {filteredSections.map((section) => (
              <div key={section.id} className="space-y-2">
                <div className="flex items-center justify-between pt-2 pb-1 border-b border-neutral-border">
                  <h3 className="text-sm font-bold text-text-primary font-serif uppercase tracking-wider">
                    {section.title}
                  </h3>
                  <Link
                    href={section.href}
                    className="text-xs font-semibold text-green-500 hover:underline flex items-center gap-1 dark:text-status-success-text"
                  >
                    Bölüme Git <ArrowRight className="size-3" />
                  </Link>
                </div>
                {section.items.map((item) => (
                  <div
                    key={item.id}
                    title={item.title}
                          onClick={() => openItem(item)}
                    className="flex items-center justify-between h-[52px] px-4 rounded-[10px] bg-neutral-white border border-neutral-border hover:bg-highlight-price-bg/40 transition-colors cursor-pointer dark:hover:bg-highlight-price-bg"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="size-4 text-green-800 dark:text-status-success-text" />
                      <span className="text-[14px] text-text-primary">{item.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
{"print" in item.open && <Printer className="size-4 text-text-secondary" />}
                      <ArrowRight className="size-4 text-neutral-border-strong" />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
