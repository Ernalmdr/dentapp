"use client";

import { useTheme } from "@/components/theme/ThemeProvider";
import { useHydrated } from "@/lib/use-local-storage";
import { Sun, Moon } from "lucide-react";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const mounted = useHydrated();

  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="h-9 w-9 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-2xs bg-neutral-surface border border-neutral-border text-text-body hover:bg-neutral-soft hover:text-text-primary active:scale-95"
      title={isDark ? "Aydınlık Temaya Geç" : "Koyu Temaya Geç"}
      aria-label="Temayı Değiştir"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-green-300 transition-transform duration-200 rotate-0 hover:rotate-45" />
      ) : (
        <Moon className="h-4 w-4 text-green-500 dark:text-status-success-text transition-transform duration-200 -rotate-12 hover:rotate-0" />
      )}
    </button>
  );
}
