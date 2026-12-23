"use client";

import { useState } from "react";
import { AlertTriangle, BookOpen, Check, Clock, Pencil, Plus, Printer, RotateCcw, Trash2, type LucideIcon } from "lucide-react";
import { BookletDocument } from "@/components/documents/GenericDocument";
import { ProtocolFormModal } from "@/components/education/ProtocolFormModal";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import EmptyState from "@/components/ui/EmptyState";
import FilterSelect from "@/components/ui/FilterSelect";
import SearchInput from "@/components/ui/SearchInput";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import {
  ASSISTANT_PROTOCOLS,
  PROTOCOL_CATEGORIES,
  PROTOCOL_ROLES,
  protocolPrintData,
  type AssistantProtocol,
} from "@/lib/assistant-protocols";
import { useClinicContent } from "@/lib/clinic-content";
import { useDailyTicks } from "@/lib/use-daily-ticks";
import { cn } from "@/lib/utils";

const fold = (text: string) => text.toLocaleLowerCase("tr-TR");

export default function DrDentesPage() {
  const { showToast, confirm, openPrintPreview, openPrintDocument } = useModal();
  const { items: protocols, canEdit, isOwn, saveItem, removeItem } = useClinicContent("protocols", ASSISTANT_PROTOCOLS);
  const { isTicked, toggle, clear } = useDailyTicks();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [role, setRole] = useState("");
  /** "new", or the protocol being edited. */
  const [form, setForm] = useState<AssistantProtocol | "new" | null>(null);

  const query = fold(search.trim());
  const shown = protocols.filter(
    (p) =>
      (!category || p.category === category) &&
      (!role || p.role === role || p.role === "Tüm Ekip") &&
      fold([p.title, p.description, ...p.checklist.map((t) => t.text), ...p.sterileInstruments].join(" ")).includes(query),
  );

  const remove = async (protocol: AssistantProtocol) => {
    const ok = await confirm({
      title: "Protokol Silinsin mi?",
      description: `"${protocol.title}" klinikteki herkes için silinir.`,
      confirmLabel: "Protokolü Sil",
    });
    if (!ok) return;
    try {
      await removeItem(protocol.id);
      showToast("Protokol silindi.", "success");
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  return (
    <div className="space-y-6">
      <BannerHeader
        title="Dr.DENTES Eğitimi"
        description="Klinik ekibi için çalışma protokolleri ve günlük kontrol listeleri."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Dr.DENTES Eğitimi" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={shown.length === 0}
              onClick={() =>
                openPrintDocument({
                  title: "Klinik Protokolleri El Kitabı",
                  content: <BookletDocument title="Klinik Protokolleri El Kitabı" parts={shown.map(protocolPrintData)} />,
                })
              }
              className={cn(softButton, "disabled:opacity-50")}
            >
              <BookOpen className="h-4 w-4" />
              El Kitabı Yazdır ({shown.length})
            </button>
            {canEdit && (
              <button type="button" onClick={() => setForm("new")} className={primaryButton}>
                <Plus className="h-4 w-4" />
                Yeni Protokol
              </button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput value={search} onChange={setSearch} label="Protokol ara" placeholder="Protokol, adım veya alet ara" className="w-full sm:w-80 lg:w-96" />
        <FilterSelect
          label="Kategori"
          value={category}
          onChange={setCategory}
          options={[{ value: "", label: "Tümü" }, ...PROTOCOL_CATEGORIES.map((c) => ({ value: c, label: c }))]}
        />
        <FilterSelect
          label="Sorumlu"
          value={role}
          onChange={setRole}
          options={[{ value: "", label: "Herkes" }, ...PROTOCOL_ROLES.filter((r) => r !== "Tüm Ekip").map((r) => ({ value: r, label: r }))]}
        />
      </div>
      <p className="text-xs text-text-secondary">İşaretler bu cihazda tutulur ve her gün sıfırdan başlar.</p>

      {shown.length === 0 ? (
        <EmptyState
          size="page"
          variant="filter"
          message="Protokol Bulunamadı"
          subMessage="Aramayı ya da filtreleri değiştirin."
          action={{ label: "Filtreleri Temizle", onClick: () => (setSearch(""), setCategory(""), setRole("")) }}
        />
      ) : (
        <div className="space-y-5">
          {shown.map((protocol) => {
            const done = protocol.checklist.filter((t) => isTicked(t.id)).length;
            const complete = done === protocol.checklist.length;
            return (
              <article key={protocol.id} className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-border pb-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
                      <span className="font-semibold">{protocol.category}</span>
                      <span>{protocol.role}</span>
                      {protocol.estimatedTime && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {protocol.estimatedTime}
                        </span>
                      )}
                    </p>
                    <h2 className="mt-1 font-serif text-lg text-text-primary">{protocol.title}</h2>
                  </div>
                  <div className="flex items-center gap-1">
                    <span
                      className={cn(
                        "mr-1 rounded-full px-3 py-1 text-xs font-semibold tabular-nums",
                        complete ? "bg-status-success-bg text-status-success-text" : "bg-neutral-track text-text-secondary",
                      )}
                    >
                      {complete ? "Tamamlandı" : `${done} / ${protocol.checklist.length}`}
                    </span>
                    <IconButton label="İşaretleri temizle" icon={RotateCcw} disabled={done === 0} onClick={() => clear(protocol.checklist.map((t) => t.id))} />
                    <IconButton label="Protokolü yazdır" icon={Printer} onClick={() => openPrintPreview(protocolPrintData(protocol))} />
                    {isOwn(protocol.id) && canEdit && (
                      <>
                        <IconButton label="Protokolü düzenle" icon={Pencil} onClick={() => setForm(protocol)} />
                        <IconButton label="Protokolü sil" icon={Trash2} onClick={() => remove(protocol)} />
                      </>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-text-secondary">{protocol.description}</p>

                <ul className="mt-4 space-y-2">
                  {protocol.checklist.map((task) => {
                    const ticked = isTicked(task.id);
                    return (
                      <li key={task.id}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={ticked}
                          onClick={() => toggle(task.id)}
                          className={cn(
                            "flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3 text-left text-xs transition-colors",
                            ticked
                              ? "border-event-green-border bg-status-success-bg/40 text-text-secondary line-through"
                              : "border-neutral-border bg-neutral-white font-medium text-text-primary hover:bg-neutral-track",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                              ticked ? "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400" : "border-neutral-border-strong",
                            )}
                          >
                            {ticked && <Check className="h-3 w-3" />}
                          </span>
                          {task.text}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {protocol.sterileInstruments.length > 0 && (
                  <p className="mt-4 text-xs text-text-secondary">
                    <strong className="font-semibold text-text-primary">Alet ve malzemeler: </strong>
                    {protocol.sterileInstruments.join(", ")}
                  </p>
                )}
                {protocol.safetyWarnings.length > 0 && (
                  <ul className="mt-3 space-y-1.5 rounded-xl bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning-text">
                    {protocol.safetyWarnings.map((warning) => (
                      <li key={warning} className="flex items-start gap-2">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {warning}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      )}

      {form && <ProtocolFormModal protocol={form === "new" ? undefined : form} onClose={() => setForm(null)} onSave={saveItem} />}
    </div>
  );
}

function IconButton({ label, icon: Icon, onClick, disabled }: { label: string; icon: LucideIcon; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="cursor-pointer rounded-lg p-2 text-text-secondary hover:bg-neutral-soft hover:text-text-primary disabled:cursor-default disabled:opacity-40"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
