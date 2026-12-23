"use client";

import { useState } from "react";
import { AlertTriangle, BookOpen, CheckCircle2, Eye, Pencil, Plus, Printer, Send, Trash2 } from "lucide-react";
import { BookletDocument } from "@/components/documents/GenericDocument";
import { GuideFormModal } from "@/components/education/GuideFormModal";
import { GuideShareModal } from "@/components/education/GuideShareModal";
import BannerHeader from "@/components/layout/BannerHeader";
import { DetailDialog } from "@/components/ui/DetailDialog";
import { useModal } from "@/components/modals/ModalContext";
import EmptyState from "@/components/ui/EmptyState";
import FilterSelect from "@/components/ui/FilterSelect";
import SearchInput from "@/components/ui/SearchInput";
import { primaryButton, primaryButtonSmall, softButton, softButtonSmall } from "@/components/ui/button-styles";
import { useClinicContent } from "@/lib/clinic-content";
import { EDUCATION_GUIDES, GUIDE_CATEGORIES, guidePrintData, type EducationGuide } from "@/lib/education-guides";

const fold = (text: string) => text.toLocaleLowerCase("tr-TR");

type Dialog = { kind: "detail" | "share" | "edit"; guide: EducationGuide } | { kind: "new" };

export default function HastaEgitimiPage() {
  const { showToast, confirm, openPrintPreview, openPrintDocument } = useModal();
  const { items: guides, canEdit, isOwn, saveItem, removeItem } = useClinicContent("guides", EDUCATION_GUIDES);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const query = fold(search.trim());
  const shown = guides.filter(
    (g) => (!category || g.category === category) && fold(`${g.title} ${g.summary} ${g.targetAudience}`).includes(query),
  );
  const close = () => setDialog(null);
  const print = (guide: EducationGuide) => openPrintPreview(guidePrintData(guide));

  const remove = async (guide: EducationGuide) => {
    const ok = await confirm({
      title: "Rehber Silinsin mi?",
      description: `"${guide.title}" klinikteki herkes için silinir.`,
      confirmLabel: "Rehberi Sil",
    });
    if (!ok) return;
    try {
      await removeItem(guide.id);
      showToast("Rehber silindi.", "success");
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  return (
    <div className="space-y-6">
      <BannerHeader
        title="Hasta Eğitimi"
        description="Tedavi öncesi ve sonrası bakım rehberleri. Yazdırıp verebilir ya da WhatsApp ile gönderebilirsiniz."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Hasta Eğitimi" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={shown.length === 0}
              onClick={() =>
                openPrintDocument({
                  title: "Hasta Eğitim Kitapçığı",
                  content: <BookletDocument title="Hasta Eğitim Kitapçığı" parts={shown.map(guidePrintData)} />,
                })
              }
              className={`${softButton} disabled:opacity-50`}
            >
              <BookOpen className="h-4 w-4" />
              Kitapçık Yazdır ({shown.length})
            </button>
            {canEdit && (
              <button type="button" onClick={() => setDialog({ kind: "new" })} className={primaryButton}>
                <Plus className="h-4 w-4" />
                Yeni Rehber
              </button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput value={search} onChange={setSearch} label="Rehber ara" placeholder="Rehber, tedavi veya hasta grubu ara" className="w-full sm:w-80 lg:w-96" />
        <FilterSelect
          label="Kategori"
          value={category}
          onChange={setCategory}
          options={[{ value: "", label: "Tümü" }, ...GUIDE_CATEGORIES.map((c) => ({ value: c, label: c }))]}
        />
      </div>

      {shown.length === 0 ? (
        <EmptyState
          size="page"
          variant="filter"
          message="Rehber Bulunamadı"
          subMessage="Aramayı ya da kategoriyi değiştirin."
          action={{ label: "Filtreleri Temizle", onClick: () => (setSearch(""), setCategory("")) }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((guide) => (
            <article key={guide.id} className="flex flex-col rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-status-success-bg px-2.5 py-1 text-xs font-semibold text-status-success-text">{guide.category}</span>
                {isOwn(guide.id) && canEdit && (
                  <span className="flex gap-1">
                    <IconButton label="Rehberi düzenle" icon={Pencil} onClick={() => setDialog({ kind: "edit", guide })} />
                    <IconButton label="Rehberi sil" icon={Trash2} onClick={() => remove(guide)} />
                  </span>
                )}
              </div>
              <h2 className="mt-3 font-serif text-lg leading-snug text-text-primary">{guide.title}</h2>
              {guide.targetAudience && <p className="mt-1 text-xs text-text-secondary">{guide.targetAudience}</p>}
              <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-text-body">{guide.summary}</p>
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                <button type="button" onClick={() => setDialog({ kind: "share", guide })} className={primaryButtonSmall}>
                  <Send className="h-3.5 w-3.5" /> Hastaya Gönder
                </button>
                <button type="button" onClick={() => setDialog({ kind: "detail", guide })} className={softButtonSmall}>
                  <Eye className="h-3.5 w-3.5" /> Oku
                </button>
                <button type="button" onClick={() => print(guide)} className={softButtonSmall}>
                  <Printer className="h-3.5 w-3.5" /> Yazdır
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {dialog?.kind === "detail" && (
        <DetailDialog
          title={dialog.guide.title}
          subtitle={[dialog.guide.category, dialog.guide.targetAudience].filter(Boolean).join(" · ")}
          onClose={close}
          footer={
            <>
              <button type="button" onClick={() => print(dialog.guide)} className={softButtonSmall}>
                <Printer className="h-3.5 w-3.5" /> Yazdır
              </button>
              <button type="button" onClick={() => setDialog({ kind: "share", guide: dialog.guide })} className={primaryButtonSmall}>
                <Send className="h-3.5 w-3.5" /> Hastaya Gönder
              </button>
            </>
          }
        >
          <p>{dialog.guide.summary}</p>
          {dialog.guide.importantRules.length > 0 && (
            <ul className="space-y-2 rounded-xl border border-neutral-border bg-neutral-white p-4">
              {dialog.guide.importantRules.map((rule) => (
                <li key={rule} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success-text" />
                  {rule}
                </li>
              ))}
            </ul>
          )}
          {dialog.guide.steps.map((step) => (
            <div key={step.title}>
              <h4 className="font-semibold text-text-primary">{step.title}</h4>
              <p className="mt-0.5">{step.desc}</p>
            </div>
          ))}
          {dialog.guide.warningNote && (
            <p className="flex items-start gap-2 rounded-xl bg-status-danger-bg p-3.5 text-status-danger-text">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {dialog.guide.warningNote}
            </p>
          )}
        </DetailDialog>
      )}
      {dialog?.kind === "share" && <GuideShareModal guide={dialog.guide} onClose={close} />}
      {(dialog?.kind === "new" || dialog?.kind === "edit") && (
        <GuideFormModal guide={dialog.kind === "edit" ? dialog.guide : undefined} onClose={close} onSave={saveItem} />
      )}
    </div>
  );
}

function IconButton({ label, icon: Icon, onClick }: { label: string; icon: typeof Pencil; onClick: () => void }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} className="cursor-pointer rounded-lg p-1.5 text-text-secondary hover:bg-neutral-soft hover:text-text-primary">
      <Icon className="h-4 w-4" />
    </button>
  );
}
