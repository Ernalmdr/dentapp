"use client";

import { useState } from "react";
import Link from "next/link";
import { ImageIcon, Plus, Search } from "lucide-react";
import { primaryButton } from "@/components/ui/button-styles";
import { XRAY_PATH, type Conversation } from "@/lib/ai-demo";
import { cn } from "@/lib/utils";

const GROUPS = ["Bugün", "Dün", "Bu Hafta"] as const;
const row = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-colors cursor-pointer";

interface Props {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  className?: string;
}

export default function ConversationList({ conversations, activeId, onSelect, onNew, className }: Props) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLocaleLowerCase("tr");
  const matches = (title: string) => title.toLocaleLowerCase("tr").includes(search);
  const visible = conversations.filter((c) => matches(c.title));
  const showXray = matches("Panoramik Röntgen Analizi");

  return (
    <nav aria-label="Sohbetler" className={cn("rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-2xs", className)}>
      <button type="button" onClick={onNew} className={cn(primaryButton, "w-full")}>
        <Plus className="h-4 w-4" />
        Yeni Sohbet
      </button>
      <label className="relative mt-3 block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-placeholder" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Sohbetlerde ara..."
          aria-label="Sohbetlerde ara"
          className="w-full rounded-xl border border-neutral-border bg-neutral-white py-2.5 pl-9 pr-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-placeholder hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:focus:border-green-400 dark:focus:ring-green-400"
        />
      </label>

      {visible.length === 0 && !showXray && <p className="px-3 py-6 text-center text-xs text-text-secondary">Eşleşen sohbet bulunamadı.</p>}
      {GROUPS.map((group) => {
        const items = visible.filter((c) => c.group === group);
        const hasXray = group === "Bugün" && showXray;
        if (items.length === 0 && !hasXray) return null;
        return (
          <section key={group} className="mt-4">
            <h2 className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">{group}</h2>
            {items.map(({ id, title, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                aria-current={id === activeId ? "true" : undefined}
                className={cn(row, id === activeId ? "bg-green-800 text-white dark:bg-green-400" : "text-text-body hover:bg-neutral-soft")}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{title}</span>
              </button>
            ))}
            {hasXray && (
              <Link href={XRAY_PATH} className={cn(row, "text-text-body hover:bg-neutral-soft")}>
                <ImageIcon className="h-4 w-4 shrink-0" />
                <span className="truncate">Panoramik Röntgen Analizi</span>
              </Link>
            )}
          </section>
        );
      })}
    </nav>
  );
}
