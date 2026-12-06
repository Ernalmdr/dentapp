"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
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
 */
function useCollapsedPreference() {
  return useLocalStorageState<boolean>(COLLAPSED_STORAGE_KEY, false, parseBoolean);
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
