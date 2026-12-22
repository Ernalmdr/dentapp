"use client";

import React, { Suspense } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import TopBar from "@/components/layout/TopBar";
import { SidebarProvider, useSidebar } from "@/lib/sidebar-context";
import { DoctorProfileModal } from "@/components/modals/DoctorProfileModal";
import HelpWidget from "@/components/layout/HelpWidget";
import OfflineBanner from "@/components/layout/OfflineBanner";
import { cn } from "@/lib/utils";
import { isStandalonePage } from "@/lib/public-routes";
import { authClient } from "@/lib/auth-client";
import { TWO_FACTOR_SETUP_PATH, needsTwoFactorSetup } from "@/lib/two-factor";
import { useModal } from "@/components/modals/ModalContext";
import { IdleWarningModal } from "@/components/auth/IdleWarningModal";
import { useIdleLogout } from "@/lib/use-idle-logout";

/** Signed-in pages: send accounts without 2FA to its setup, and sign out after inactivity. */
function SessionGuards() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const mustSetUp = Boolean(session && needsTwoFactorSetup(session.user));
  React.useEffect(() => {
    if (mustSetUp) router.replace(TWO_FACTOR_SETUP_PATH);
  }, [mustSetUp, router]);
  const { secondsLeft, stay, signOutNow } = useIdleLogout(Boolean(session));
  const { showToast } = useModal();
  if (secondsLeft === null) return null;
  const onStay = () => {
    stay();
    showToast("Oturumunuz devam ediyor.", "success");
  };
  return <IdleWarningModal secondsLeft={secondsLeft} onStay={onStay} onSignOut={signOutNow} />;
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = isStandalonePage(pathname);
  const { isCollapsed, isMobileOpen, toggleMobile } = useSidebar();

  if (isAuthPage) {
    return (
      <div className="min-h-screen w-full flex-1 bg-neutral-bg text-text-primary">
        {children}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-screen w-full bg-neutral-bg overflow-x-hidden">
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          onClick={toggleMobile}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs md:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Collapsible Left Sidebar (72px / 248px) */}
      <Sidebar />

      {/* Main Content Area with Dynamic Margin */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 app-main-content relative overflow-x-hidden min-h-screen transition-[margin] duration-300 ease-in-out",
          isCollapsed ? "md:ml-[72px]" : "md:ml-[248px]",
          "ml-0"
        )}
      >
        {/* Figma Arka Plan Diş / Klinik İllüstrasyonu: dar ekranlarda sayfa başlığının üstüne bindiği için yalnızca xl ve üstünde */}
        <div className="hidden xl:block absolute right-[120px] 2xl:right-[300px] top-[10px] w-[400px] h-[300px] pointer-events-none select-none z-0 opacity-90 overflow-hidden">
          <img
            src="/images/figma/banner-illustration.png"
            alt="Diş İllüstrasyonu"
            className="w-full h-full object-contain pointer-events-none"
          />
        </div>

        <SessionGuards />
        {/* One sticky block so the offline strip stays above the top bar while scrolling */}
        <div className="sticky top-0 z-30">
          <OfflineBanner />
          <TopBar />
        </div>
        <main className="flex-1 overflow-y-auto p-3.5 pb-20 sm:p-5 sm:pb-20 md:p-8 md:pb-20 max-w-[1600px] w-full mx-auto relative z-10">
          {children}
        </main>
        <HelpWidget />
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <Suspense
        fallback={
          <div className="flex h-full min-h-screen w-full bg-neutral-bg">
            {children}
          </div>
        }
      >
        <AppShellInner>{children}</AppShellInner>
      </Suspense>

      {/* Global Doctor Profile Modal */}
      <DoctorProfileModal />
    </SidebarProvider>
  );
}
