"use client";

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { useLocalStorageState } from "@/lib/use-local-storage";

type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

interface ThemeContextType {
  /** The theme actually shown. */
  theme: Theme;
  /** What the user chose; "system" follows the OS setting. */
  preference: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  preference: "system",
  setTheme: () => {},
  toggleTheme: () => {},
});

const THEME_STORAGE_KEY = "dentapp-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

// Older versions stored the bare string (dark), the storage hook stores JSON ("dark").
function parseTheme(raw: string): Theme | null {
  const value = raw.replace(/"/g, "");
  return value === "light" || value === "dark" ? value : null;
}

function subscribeToSystemTheme(onChange: () => void) {
  const mql = window.matchMedia(DARK_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function applyTheme(t: Theme) {
  const root = document.documentElement;
  if (t === "dark") {
    root.classList.add("dark");
    root.classList.remove("light");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.classList.add("light");
    root.style.colorScheme = "light";
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // 1. An explicit choice saved in localStorage wins
  const [savedTheme, setSavedTheme] = useLocalStorageState<Theme | null>(
    THEME_STORAGE_KEY,
    null,
    parseTheme
  );
  // 2. Otherwise follow the system preference
  const prefersDark = useSyncExternalStore(
    subscribeToSystemTheme,
    () => window.matchMedia(DARK_QUERY).matches,
    () => false
  );
  const theme: Theme = savedTheme ?? (prefersDark ? "dark" : "light");

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setTheme = (newTheme: ThemePreference) => {
    // "system" clears the saved choice so the OS preference applies again
    setSavedTheme(newTheme === "system" ? null : newTheme);
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme, preference: savedTheme ?? "system", setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
