"use client";

import { X } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AXIS_TICK, TOOLTIP_BOX, tooltipCursor } from "@/components/reports/chart-style";
import { ghostButtonSmall } from "@/components/ui/button-styles";
import { formatDateTime } from "@/lib/documents";
import { stockLevels, type StockItem, type StockMovement } from "@/lib/stock";
import { cn } from "@/lib/utils";

export const quantity = (value: number) => value.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
export const signed = (value: number) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${quantity(Math.abs(value))}`;

interface LevelPoint {
  /** Position on the axis: movements of one day must not fall on top of each other. */
  step: number;
  label: string;
  title: string;
  level: number;
}

function LevelTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: LevelPoint }[] }) {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;
  return (
    <div className={TOOLTIP_BOX}>
      <p className="font-semibold tabular-nums">{quantity(point.level)}</p>
      <p className="mt-0.5 tabular-nums">{point.title}</p>
    </div>
  );
}

interface ItemStockLevelProps {
  item: StockItem;
  movements: StockMovement[];
  /** Every movement of the period is in `movements`, so its opening level is known. */
  complete: boolean;
  onClose: () => void;
}

/** One item's stock now and how it got there. */
export function ItemStockLevel({ item, movements, complete, onClose }: ItemStockLevelProps) {
  const { opening, added, removed, oldestFirst } = stockLevels(movements);
  const points: LevelPoint[] = [
    { step: 0, label: "Başlangıç", title: "Dönem başı", level: opening },
    ...oldestFirst.map((m, index) => {
      const title = formatDateTime(m.createdAt);
      return { step: index + 1, label: title.slice(0, 5), title, level: m.quantityAfter };
    }),
  ];
  const figures = [
    { label: complete ? "Dönem başı" : "İlk hareketten önce", value: `${quantity(opening)} ${item.unit}` },
    { label: "Toplam giriş", value: signed(added) },
    { label: "Toplam çıkış", value: signed(removed) },
  ];

  return (
    <section className="mb-8 grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-14">
      <div>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-serif text-[28px] leading-tight text-text-primary">{item.name}</h2>
          <button type="button" onClick={onClose} className={cn(ghostButtonSmall, "-mr-3 shrink-0")}>
            <X className="h-3.5 w-3.5" />
            Tümüne Dön
          </button>
        </div>
        <p className="mt-1 text-[13px] text-text-secondary">{[item.barcode, item.brand, item.lotNo && `Lot ${item.lotNo}`].filter(Boolean).join(", ")}</p>
        <p className="mt-4 flex items-baseline gap-3 text-sm text-text-secondary">
          <span className={cn("font-serif text-[72px] leading-none tabular-nums", item.status === "Kritik" ? "text-status-danger-text" : "text-text-primary")}>{quantity(item.quantity)}</span>
          {item.unit}, güncel stok
        </p>
        {movements.length > 0 && (
          <dl className="mt-5 divide-y divide-neutral-border">
            {figures.map(({ label, value }) => (
              <div key={label} className="flex justify-between py-2.5 text-sm text-text-body">
                <dt>{label}</dt>
                <dd className="font-semibold text-text-primary tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {movements.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-2 text-[13px] text-text-secondary">
            <span className="w-5 border-t-2 border-dashed border-text-icon-muted" />
            Kritik eşik {quantity(item.minThreshold)} {item.unit}
          </p>
          <div className="h-60 w-full" role="img" aria-label="Stok seviyesinin seyri; değerler aşağıdaki listede de yer alır.">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 20, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--neutral-border)" />
                <XAxis dataKey="step" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: "var(--text-icon-muted)" }} minTickGap={24} tickFormatter={(step: number) => points[step]?.label ?? ""} />
                <YAxis domain={[0, "auto"]} allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} tickFormatter={quantity} />
                <ReferenceLine y={item.minThreshold} stroke="var(--text-icon-muted)" strokeDasharray="5 5" ifOverflow="extendDomain" />
                <Tooltip content={LevelTooltip} cursor={tooltipCursor} />
                <Line
                  type="stepAfter"
                  dataKey="level"
                  stroke="var(--chart-green)"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, fill: "var(--chart-green)", stroke: "var(--neutral-bg)", strokeWidth: 2 }}
                  label={points.length <= 10 ? { position: "top", fontSize: 13, fontWeight: 600, fill: "var(--text-primary)", formatter: (v: unknown) => quantity(Number(v)) } : false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
}
