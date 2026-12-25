"use client";

import { Search, Bell, LayoutGrid, Plus, PanelLeft, Menu } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useModal } from "@/components/modals/ModalContext";
import { NotificationsPopover } from "@/components/modals/NotificationsPopover";
import { PhoneSwitch } from "@/legacy-phone/PhoneSwitch";
import { NotificationsPopover as LegacyNotificationsPopover } from "@/legacy-phone/components/modals/NotificationsPopover";
import { ShortcutsPopover } from "@/components/modals/ShortcutsPopover";
import { useAuth } from "@/lib/auth-context";
import { useSidebar } from "@/lib/sidebar-context";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/lib/notifications-client";

export default function TopBar() {
  const { openCommandPalette, isNotificationsOpen, toggleNotifications, toggleShortcuts, openAppointmentModal } = useModal();
  const { user, isAuthenticated, openProfileModal } = useAuth();
  const { reload: reloadNotifications, ...notifications } = useNotifications(isAuthenticated, user.id);
  const { isCollapsed, toggleCollapse, toggleMobile } = useSidebar();

  return (
    // The blur sits on a pseudo-element: on the header itself it would trap the popovers' fixed layers inside the bar.
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between px-3.5 sm:px-6 md:px-8 transition-colors border-b border-neutral-border gap-2 before:absolute before:inset-0 before:-z-10 before:bg-neutral-bg/92 before:backdrop-blur-md">
      {/* Left Area: Toggle + Search Bar */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 max-w-xs sm:max-w-md min-w-0">
        {/* Desktop Sidebar Toggle Button */}
        <button
          type="button"
          onClick={toggleCollapse}
          className="hidden md:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-surface border border-neutral-border text-text-body hover:bg-neutral-soft transition-colors cursor-pointer shadow-2xs"
          title={isCollapsed ? "Menüyü Genişlet (Ctrl+B)" : "Menüyü Daralt (Ctrl+B)"}
          aria-label="Menü Boyutu"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        {/* Mobile Hamburger Toggle Button */}
        <button
          type="button"
          onClick={toggleMobile}
          className="md:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-surface border border-neutral-border text-text-body hover:bg-neutral-soft transition-colors cursor-pointer shadow-2xs"
          title="Menüyü Aç"
          aria-label="Mobil Menü"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Search Bar - Styled to match Figma Neutral/Surface #FBFAF7 and Border #E6E1D8 */}
        <div className="relative w-full min-w-0">
          <button
            type="button"
            onClick={() => openCommandPalette()}
            className="w-full flex items-center justify-between h-9 sm:h-10 rounded-xl px-2.5 sm:px-3.5 text-sm shadow-2xs hover:border-green-800 dark:hover:border-green-400 transition-all cursor-pointer group bg-neutral-surface border border-neutral-border text-text-secondary"
          >
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <Search className="h-4 w-4 shrink-0 text-text-placeholder" />
              <span className="text-xs sm:text-sm text-text-placeholder truncate">
                Hasta veya sayfa ara
              </span>
            </div>
            <kbd
              className="hidden sm:inline-block pointer-events-none rounded px-2 py-0.5 text-[10px] tabular-nums font-medium shadow-2xs bg-neutral-track border border-neutral-border text-text-secondary shrink-0"
            >
              ⌘K
            </kbd>
          </button>
        </div>
      </div>

      {/* Right Actions */}
      <div className="relative flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Theme Toggle (Aydınlık / Karanlık) */}
        <ThemeToggle />

        {/* Notifications Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              // Opening the bell also checks for anything new since the last poll.
              reloadNotifications();
              toggleNotifications();
            }}
            aria-label={notifications.unreadCount ? `Bildirimler, ${notifications.unreadCount} okunmamış` : "Bildirimler"}
            aria-expanded={isNotificationsOpen}
            className={cn(
              "relative h-9 w-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer shadow-2xs bg-neutral-surface border text-text-body",
              isNotificationsOpen ? "border-green-400 ring-2 ring-green-400/30" : "border-neutral-border",
            )}
          >
            <Bell className="h-4 w-4" />
            {notifications.unreadCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-status-danger-text px-1 text-[10px] font-bold text-white dark:text-green-900">
                {notifications.unreadCount > 99 ? "99+" : notifications.unreadCount}
              </span>
            )}
          </button>
          <PhoneSwitch legacy={<LegacyNotificationsPopover {...notifications} onRetry={reloadNotifications} />}>
            <NotificationsPopover {...notifications} onRetry={reloadNotifications} />
          </PhoneSwitch>
        </div>

        {/* Apps Grid Shortcuts */}
        <div className="relative">
          <button
            type="button"
            onClick={toggleShortcuts}
            aria-label="Kısayollar"
            className="h-9 w-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer shadow-2xs bg-neutral-surface border border-neutral-border text-text-body"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <ShortcutsPopover />
        </div>

        {/* Doctor Avatar Pill / Profile Trigger */}
        <button
          type="button"
          onClick={openProfileModal}
          title="Doktor Profilini Düzenle"
          className="flex items-center gap-2 px-2 sm:px-2.5 py-1 rounded-xl shadow-2xs transition-colors cursor-pointer bg-neutral-surface border border-neutral-border"
        >
          <div
            suppressHydrationWarning
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold text-sidebar-img-hl shrink-0 bg-green-900 dark:bg-neutral-white"
          >
            {user.name
              .split(" ")
              .filter((p) => !p.startsWith("Dr."))
              .map((n) => n[0])
              .slice(0, 2)
              .join("")}
          </div>
          <span
            suppressHydrationWarning
            className="hidden lg:inline text-xs font-semibold text-text-primary"
          >
            {user.name}
          </span>
        </button>

        {/* + Yeni Randevu Button — Green/800 #1F3327 */}
        <button
          type="button"
          onClick={() => openAppointmentModal()}
          className="flex items-center gap-1.5 rounded-xl px-2.5 sm:px-4 py-2 text-xs font-bold text-white transition-all shadow-xs cursor-pointer hover:opacity-95 active:scale-95 shrink-0"
          style={{
            backgroundColor: "#1F3327",
          }}
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Yeni Randevu</span>
        </button>
      </div>
    </header>
  );
}
