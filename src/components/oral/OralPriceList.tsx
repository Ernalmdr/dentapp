"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { OralCard } from "@/components/oral/OralTreatmentForm";
import { settingsInputClass } from "@/components/settings/SettingsUI";
import EmptyState from "@/components/ui/EmptyState";
import { cn, formatCurrency } from "@/lib/utils";

interface OralPriceListProps {
  /** Name of the tariff that the prices come from. */
  tariffName: string;
  items: { id: string; name: string; price: number }[];
  selectedId: string;
  onSelect: (id: string) => void;
}

/** Prices of the chosen tariff; a click picks the treatment in the form. */
export default function OralPriceList({ tariffName, items, selectedId, onSelect }: OralPriceListProps) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLocaleLowerCase("tr");
  const matches = items.filter((i) => i.name.toLocaleLowerCase("tr").includes(needle));

  return (
    <OralCard title="Tedavi Listesi / Fiyatlar" badge={<span className="text-xs text-text-secondary">{tariffName}</span>}>
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tedavi ara" aria-label="Tedavi ara" className={cn(settingsInputClass, "pl-9!")} />
      </div>
      {matches.length === 0 ? (
        <EmptyState variant="filter" size="row" message="Eşleşen Tedavi Yok" />
      ) : (
        <ul className="max-h-72 divide-y divide-highlight-price-border overflow-y-auto rounded-xl bg-highlight-price-bg">
          {matches.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelect(item.id)}
                aria-pressed={item.id === selectedId}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-left text-xs text-text-primary transition-colors hover:bg-highlight-price-border",
                  item.id === selectedId && "font-semibold",
                )}
              >
                {item.name}
                <span className="whitespace-nowrap tabular-nums">{formatCurrency(item.price)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </OralCard>
  );
}
