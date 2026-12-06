"use client";

import React, { createContext, useCallback, useContext, useState, useEffect, useSyncExternalStore } from "react";
import { useLocalStorageState } from "./use-local-storage";

interface SidebarContextType {
  isMobileOpen: boolean;
  toggleMobile: () => void;
  setIsMobileOpen: (val: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

const COLLAPSED_STORAGE_KEY = "dentapp_sidebar_collapsed";
// Saved preference is stored as "true"/"false" in localStorage
const parseBoolean = (raw: string) => raw === "true";

/**
 * The collapsed preference is read from localStorage by each component that
 * uses it, not passed down through context. Parts of the layout sit inside a
 * Suspense boundary that hydrates after the provider; if the provider passed
 * the stored value down, those parts would hydrate with "collapsed" against
 * server HTML rendered as "expanded" (React error #418). Reading the store
 * per component lets each one hydrate with the server value first.
 *
 * Until the user picks a mode (stored value is null), the menu is collapsed
 * below the lg breakpoint, so a tablet keeps most of its width for content.
 */
const BELOW_LG_QUERY = "(max-width: 1023.98px)";

function subscribeBelowLg(onChange: () => void) {
  const mql = window.matchMedia(BELOW_LG_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function useIsBelowLg() {
  return useSyncExternalStore(
    subscribeBelowLg,
    () => window.matchMedia(BELOW_LG_QUERY).matches,
    () => false
  );
}

function useCollapsedPreference() {
  const [stored, setStored] = useLocalStorageState<boolean | null>(
    COLLAPSED_STORAGE_KEY,
    null,
    parseBoolean
  );
  const isBelowLg = useIsBelowLg();
  const isCollapsed = stored ?? isBelowLg;
  const setIsCollapsed = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) =>
      setStored((prev) => (typeof next === "function" ? next(prev ?? isBelowLg) : next)),
    [setStored, isBelowLg]
  );
  return [isCollapsed, setIsCollapsed] as const;
}

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [, setIsCollapsed] = useCollapsedPreference();
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);

  const toggleMobile = () => {
    setIsMobileOpen((prev) => !prev);
  };

  // Keyboard shortcut Ctrl+B or Cmd+B to toggle sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setIsCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setIsCollapsed]);

  return (
    <SidebarContext.Provider value={{ isMobileOpen, toggleMobile, setIsMobileOpen }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const ctx = useContext(SidebarContext);
  if (!ctx) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  const [isCollapsed, setIsCollapsed] = useCollapsedPreference();
  const toggleCollapse = () => {
    setIsCollapsed((prev) => !prev);
  };
  return { ...ctx, isCollapsed, setIsCollapsed, toggleCollapse };
}
