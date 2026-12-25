"use client";

import type React from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Check, Sun, Moon, Monitor, Palette, PanelLeft } from "lucide-react";
import { useSidebar } from "@/lib/sidebar-context";
import { SettingsCard } from "@/legacy-phone/components/settings/SettingsUI";
import { cn } from "@/lib/utils";

type Theme = "light" | "dark" | "system";

const THEME_OPTIONS: {
  id: Theme;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "light", label: "Açık", icon: Sun },
  { id: "dark", label: "Koyu", icon: Moon },
  { id: "system", label: "Sistem", icon: Monitor },
];

const SIDEBAR_MODES = [
  { label: "Geniş", collapsed: false },
  { label: "Dar", collapsed: true },
];

/** Choices of this browser; they apply at once, without the save button. */
export default function GorunumTab() {
  const { preference: currentTheme, setTheme } = useTheme();
  const { isCollapsed, setIsCollapsed } = useSidebar();

  return (
    <div className="space-y-5">
      <SettingsCard icon={Palette} title="Tema" description="Uygulamanın genel görünümü.">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {THEME_OPTIONS.map((option) => {
            const selected = currentTheme === option.id;
            const Icon = option.icon;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setTheme(option.id)}
                className={cn(
                  "group relative flex flex-col rounded-2xl border p-3 text-left transition-all cursor-pointer",
                  selected
                    ? "border-green-800 dark:border-green-400 ring-2 ring-green-800/15 dark:ring-green-400/25 bg-neutral-white"
                    : "border-neutral-border bg-neutral-white/70 dark:bg-neutral-white hover:border-neutral-border-strong"
                )}
              >
                {/* Visual Mini Preview */}
                <div className="mb-3 h-20 w-full overflow-hidden rounded-xl border border-neutral-border">
                  {option.id === "light" && (
                    <div className="flex h-full w-full bg-neutral-bg p-2 gap-1.5">
                      <div className="w-5 rounded-md bg-green-800" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-2/3 rounded bg-white border border-neutral-border" />
                        <div className="h-8 w-full rounded bg-white border border-neutral-border" />
                      </div>
                    </div>
                  )}
                  {option.id === "dark" && (
                    <div className="flex h-full w-full bg-green-900 p-2 gap-1.5">
                      <div className="w-5 rounded-md bg-green-800" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-2/3 rounded bg-green-800 border border-green-700" />
                        <div className="h-8 w-full rounded bg-green-800 border border-green-700" />
                      </div>
                    </div>
                  )}
                  {option.id === "system" && (
                    <div className="flex h-full w-full">
                      <div className="flex-1 bg-neutral-bg p-2 pr-1">
                        <div className="h-full rounded bg-white border border-neutral-border" />
                      </div>
                      <div className="flex-1 bg-green-900 p-2 pl-1">
                        <div className="h-full rounded bg-green-800 border border-green-700" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-text-secondary" />
                    <span className="text-[13px] font-medium text-text-primary">
                      {option.label}
                    </span>
                  </div>
                  {selected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-800 dark:bg-green-400 text-white">
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </SettingsCard>

      <SettingsCard icon={PanelLeft} title="Yan Menü" description="Dar menü yalnızca simgeleri gösterir.">
        <div className="inline-flex w-full max-w-xs rounded-xl border border-neutral-border bg-neutral-bg p-1">
          {SIDEBAR_MODES.map(({ label, collapsed }) => (
            <button
              key={label}
              type="button"
              aria-pressed={isCollapsed === collapsed}
              onClick={() => setIsCollapsed(collapsed)}
              className={cn(
                "flex-1 rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer",
                isCollapsed === collapsed ? "bg-neutral-white text-text-primary shadow-xs" : "text-text-secondary hover:text-text-primary"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </SettingsCard>
    </div>
  );
}
