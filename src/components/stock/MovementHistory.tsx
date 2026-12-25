"use client";

import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, Download, type LucideIcon } from "lucide-react";
import { useState } from "react";
import DayLedger from "@/components/ui/DayLedger";
import EmptyState from "@/components/ui/EmptyState";
import FilterSelect from "@/components/ui/FilterSelect";
import LoadState from "@/components/ui/LoadState";
import SearchInput from "@/components/ui/SearchInput";
import { outlineButton } from "@/components/ui/button-styles";
import { toDayAndTime } from "@/lib/calendar-week";
import { csvBlob } from "@/lib/csv";
import { groupByClinicDay } from "@/lib/day-groups";
import { formatDateTime } from "@/lib/documents";
import { saveBlob } from "@/lib/download";
import { MOVEMENT_PERIODS, STOCK_MOVEMENT_TYPES, type StockItem, type StockMovement } from "@/lib/stock";
import { useStockMovements } from "@/lib/stock-client";
import { cn } from "@/lib/utils";
import { ItemStockLevel, quantity, signed } from "./ItemStockLevel";

const TYPE_LOOK: Record<StockMovement["type"], { label: string; icon: LucideIcon; badge: string }> = {
  Giriş: { label: "Giriş", icon: ArrowDownToLine, badge: "bg-status-success-bg text-status-success-text" },
  Çıkış: { label: "Çıkış", icon: ArrowUpFromLine, badge: "bg-status-neutral-bg text-status-neutral-text" },
  Düzeltme: { label: "Sayım Düzeltme", icon: ClipboardCheck, badge: "bg-status-info-bg text-status-info-text" },
};

const NO_FILTERS = { search: "", type: "", days: 7, user: "" };
const fold = (text: string) => text.toLocaleLowerCase("tr-TR").trim();

interface MovementHistoryProps {
  /** The one item whose history is shown; all items when missing. */
  item?: StockItem;
  onSelectItem: (id: string | null) => void;
}

/** Hareket Geçmişi: every change of stock as a ledger by day. */
export function MovementHistory({ item, onSelectItem }: MovementHistoryProps) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const { movements, hasMore, status } = useStockMovements(filters.days, item?.id);
  const update = (patch: Partial<typeof NO_FILTERS>) => setFilters((prev) => ({ ...prev, ...patch }));
  const clear = () => {
    setFilters(NO_FILTERS);
    onSelectItem(null);
  };

  const query = item ? "" : fold(filters.search);
  const shown = movements.filter(
    (m) =>
      (!filters.type || m.type === filters.type) &&
      (!filters.user || m.userName === filters.user) &&
      (!query || fold(`${m.itemName} ${m.barcode}`).includes(query)),
  );
  const users = [...new Set([filters.user, ...movements.map((m) => m.userName ?? "")])].filter(Boolean).sort((a, b) => a.localeCompare(b, "tr"));
  const period = MOVEMENT_PERIODS.find((p) => p.days === filters.days)?.label;
  const filtered = Boolean(query || filters.type || filters.user || filters.days !== NO_FILTERS.days);

  const handleExport = () =>
    saveBlob(
      csvBlob(
        ["Tarih", "Malzeme", "Stok Kodu", "İşlem", "Miktar", "Sonraki Stok", "Birim", "Açıklama", "Kullanıcı"],
        shown.map((m) => [formatDateTime(m.createdAt), m.itemName, m.barcode, TYPE_LOOK[m.type].label, m.delta, m.quantityAfter, m.unit, m.note, m.userName]),
      ),
      "stok-hareketleri.csv",
    );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
        <SearchInput
          value={item ? item.name : filters.search}
          onChange={(search) => {
            if (item) onSelectItem(null);
            // Typing over a chosen item starts a new search; its name was never one.
            update({ search });
          }}
          label="Hareketlerde malzeme ara"
          placeholder="Malzeme adı veya stok kodu"
          className="col-span-2 w-full xl:w-auto xl:flex-1"
        />
        <FilterSelect
          label="Tür"
          value={filters.type}
          onChange={(type) => update({ type })}
          options={[{ value: "", label: "Tümü" }, ...STOCK_MOVEMENT_TYPES.map((t) => ({ value: t, label: TYPE_LOOK[t].label }))]}
        />
        <FilterSelect
          label="Tarih"
          value={String(filters.days)}
          onChange={(days) => update({ days: Number(days) })}
          options={MOVEMENT_PERIODS.map((p) => ({ value: String(p.days), label: p.label }))}
        />
        <FilterSelect
          label="Kullanıcı"
          value={filters.user}
          onChange={(user) => update({ user })}
          options={[{ value: "", label: "Herkes" }, ...users.map((name) => ({ value: name, label: name }))]}
          className="max-sm:col-span-2"
        />
        <button type="button" onClick={handleExport} disabled={shown.length === 0} className={cn(outlineButton, "max-sm:col-span-2")}>
          <Download className="h-4 w-4" />
          Dışa Aktar
        </button>
      </div>

      <LoadState {...status} title="Stok Hareketleri Yüklenemedi" size="page">
        {item && <ItemStockLevel item={item} movements={movements} complete={!hasMore} onClose={() => onSelectItem(null)} />}
        {shown.length === 0 ? (
          <EmptyState
            size="page"
            variant="filter"
            message={filtered || item ? "Bu Filtrelerle Hareket Yok" : "Son 7 Günde Hareket Yok"}
            subMessage={`${period} içinde ${item ? `“${item.name}” için ` : ""}eşleşen stok hareketi kaydedilmedi.`}
            action={filtered || item ? { label: "Filtreleri Temizle", onClick: clear } : { label: "Son 1 Yılı Göster", onClick: () => update({ days: 365 }) }}
          />
        ) : (
          <div>
            <p className="mb-4 flex justify-between gap-3 text-[13px] tabular-nums">
              <b className="font-semibold text-text-primary">{shown.length} hareket</b>
              <span className="text-text-secondary">{hasMore ? `${period}, en yeni ${movements.length} hareket içinde` : period}</span>
            </p>
            <DayLedger
              groups={groupByClinicDay(shown, (m) => m.createdAt)}
              renderItem={(m) => <MovementRow key={m.id} movement={m} onSelectItem={item ? undefined : () => onSelectItem(m.itemId)} />}
            />
          </div>
        )}
      </LoadState>
    </div>
  );
}

function MovementRow({ movement: m, onSelectItem }: { movement: StockMovement; onSelectItem?: () => void }) {
  const { label, icon: Icon, badge } = TYPE_LOOK[m.type];
  const before = Math.round((m.quantityAfter - m.delta) * 100) / 100;
  return (
    <li className="grid grid-cols-[44px_56px_minmax(0,1fr)] gap-x-3 py-3.5 text-[13px] text-text-secondary md:grid-cols-[44px_72px_minmax(0,1fr)_auto_minmax(0,210px)] md:items-center xl:grid-cols-[44px_72px_minmax(0,1fr)_140px_210px_130px]">
      <time dateTime={m.createdAt} className="pt-1 text-sm font-semibold text-text-primary tabular-nums md:pt-0">
        {toDayAndTime(new Date(m.createdAt)).time}
      </time>
      <span className={cn("text-right font-serif text-2xl leading-none tabular-nums md:text-[28px]", m.type === "Giriş" ? "text-green-500 dark:text-status-success-text" : "text-text-primary")}>
        {signed(m.delta)}
      </span>
      <div className="min-w-0">
        {onSelectItem ? (
          <button type="button" onClick={onSelectItem} title="Bu malzemenin geçmişini göster" className="cursor-pointer text-left text-[15px] font-semibold text-text-primary hover:underline">
            {m.itemName}
          </button>
        ) : (
          <p className="text-[15px] font-semibold text-text-primary">{label}</p>
        )}
        <p className="break-words">{[onSelectItem && m.barcode, m.note].filter(Boolean).join(", ")}</p>
      </div>
      <span className={cn("max-md:col-start-3 max-md:mt-1.5 max-md:justify-self-start", !onSelectItem && "max-md:hidden")}>
        {onSelectItem && (
          <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold", badge)}>
            <Icon className="h-3.5 w-3.5" />
            {label}
          </span>
        )}
      </span>
      <p className="tabular-nums max-md:col-start-3 max-md:mt-1 md:text-right">
        Önceki {quantity(before)}, sonraki{" "}
        <b className="font-semibold text-text-primary">
          {quantity(m.quantityAfter)} {m.unit}
        </b>
        <span className="block xl:hidden">{m.userName}</span>
      </p>
      <span className="hidden truncate pl-3 xl:block">{m.userName}</span>
    </li>
  );
}
