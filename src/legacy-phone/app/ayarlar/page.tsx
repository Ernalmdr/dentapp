"use client";

import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import React, { useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import BannerHeader from "@/legacy-phone/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import { useLeaveWarning } from "@/lib/use-leave-warning";
import { useScrollToActive } from "@/lib/use-scroll-to-active";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { isManagerLabel } from "@/lib/permissions";
import { SkeletonLines } from "@/legacy-phone/components/ui/Skeleton";
import EmptyState from "@/legacy-phone/components/ui/EmptyState";
import { useClinicSettings } from "@/lib/settings-client";
import { CLINIC_SETTINGS_KEYS, isClinicEmail } from "@/lib/settings-schema";
import {
  Building2,
  Users,
  Bell,
  CalendarClock,
  Receipt,
  ListChecks,
  Sparkles,
  Palette,
  ShieldCheck,
  DatabaseBackup,
  Save,
  RotateCcw,
} from "lucide-react";
import type { AllClinicSettings, SettingsTabId } from "@/lib/settings-types";

import KlinikBilgileriTab from "@/legacy-phone/components/settings/tabs/KlinikBilgileriTab";
import KullanicilarTab from "@/legacy-phone/components/settings/tabs/KullanicilarTab";
import BildirimlerTab from "@/legacy-phone/components/settings/tabs/BildirimlerTab";
import RandevuAyarlariTab from "@/legacy-phone/components/settings/tabs/RandevuAyarlariTab";
import FaturaOdemeTab from "@/legacy-phone/components/settings/tabs/FaturaOdemeTab";
import TedaviFiyatTab from "@/legacy-phone/components/settings/tabs/TedaviFiyatTab";
import AiDestekTab from "@/legacy-phone/components/settings/tabs/AiDestekTab";
import GorunumTab from "@/legacy-phone/components/settings/tabs/GorunumTab";
import { IDLE_MINUTES_KEY } from "@/lib/idle-logout";
import GuvenlikTab from "@/legacy-phone/components/settings/tabs/GuvenlikTab";
import YedeklemeVeriTab from "@/legacy-phone/components/settings/tabs/YedeklemeVeriTab";
import LoadState from "@/legacy-phone/components/ui/LoadState";

interface NavTabItem {
  id: SettingsTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SETTINGS_TABS: NavTabItem[] = [
  { id: "klinik", label: "Klinik Bilgileri", icon: Building2 },
  { id: "kullanicilar", label: "Kullanıcılar ve Yetkiler", icon: Users },
  { id: "bildirimler", label: "Bildirimler", icon: Bell },
  { id: "randevu", label: "Randevu Ayarları", icon: CalendarClock },
  { id: "fatura", label: "Fatura ve Ödeme", icon: Receipt },
  { id: "tedavi", label: "Tedavi ve Fiyat Listesi", icon: ListChecks },
  ...(SHOW_SIMULATIONS ? [{ id: "ai", label: "AI Destek", icon: Sparkles } satisfies NavTabItem] : []),
  { id: "gorunum", label: "Görünüm", icon: Palette },
  { id: "guvenlik", label: "Güvenlik", icon: ShieldCheck },
  { id: "yedekleme", label: "Yedekleme ve Veri", icon: DatabaseBackup },
];

/** Everyone has these; the other tabs belong to the clinic and are only for its managers. */
const PERSONAL_TABS: SettingsTabId[] = ["gorunum", "guvenlik"];

function AyarlarContent() {
  const { showToast } = useModal();
  const { user, registeredUsers } = useAuth();
  const isManager = isManagerLabel(user.role);
  const tabs = isManager ? SETTINGS_TABS : SETTINGS_TABS.filter((t) => PERSONAL_TABS.includes(t.id));
  const searchParams = useSearchParams();
  const router = useRouter();

  const tabParam = searchParams.get("tab") as SettingsTabId | null;
  const isValidTab = SETTINGS_TABS.some((t) => t.id === tabParam);
  const [activeTab, setActiveTab] = useState<SettingsTabId>(
    isValidTab && tabParam ? tabParam : "klinik"
  );

  // Clinic-wide tabs are saved with the button at the top; unsaved edits are kept as a draft.
  // The personal ones (Görünüm, hasta verilerini maskeleme) apply to this browser at once.
  const clinicSettings = useClinicSettings();
  const saved = clinicSettings.settings;
  const [draft, setDraft] = useState<AllClinicSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const settings = draft ?? saved;
  const isDirty = draft !== null;
  useLeaveWarning(isDirty);

  // Sync URL ?tab= changes (adjusting state during render, not in an effect)
  const [prevTabParam, setPrevTabParam] = useState(tabParam);
  if (tabParam !== prevTabParam) {
    setPrevTabParam(tabParam);
    if (tabParam && SETTINGS_TABS.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam);
    }
  }


  const handleTabChange = useCallback(
    (tabId: SettingsTabId) => {
      setActiveTab(tabId);
      router.replace(`/ayarlar?tab=${tabId}`, { scroll: false });
    },
    [router]
  );

  const updateSettings = <K extends keyof AllClinicSettings>(key: K, val: AllClinicSettings[K]) =>
    setDraft((prev) => {
      const base = prev ?? saved;
      return base && { ...base, [key]: val };
    });

  const handleSave = async () => {
    if (!draft || !saved) return;
    const changed = CLINIC_SETTINGS_KEYS.filter((key) => JSON.stringify(draft[key]) !== JSON.stringify(saved[key]));
    if (changed.includes("clinic") && !isClinicEmail(draft.clinic.email)) {
      handleTabChange("klinik");
      showToast("Klinik e-postası geçerli değil. Düzeltip yeniden kaydedin.", "error");
      return;
    }
    setSaving(true);
    try {
      await Promise.all(changed.map((key) => clinicSettings.save(key, draft[key])));
      // This browser applies the new period at once; the others read it when they next load the app.
      localStorage.setItem(IDLE_MINUTES_KEY, String(draft.idleLogout.minutes));
      setDraft(null);
      showToast("Ayarlar kaydedildi.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Ayarlar kaydedilirken bir hata oluştu.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(null);
    showToast("Kaydedilmemiş değişiklikler geri alındı.", "info");
  };

  const activeTabMeta = tabs.find((t) => t.id === activeTab) ?? tabs[0];
  const shownTab = activeTabMeta.id;
  const navRef = useScrollToActive<HTMLElement>(`${shownTab} ${registeredUsers.length > 0}`);
  // The role comes with the staff list; until then a manager would briefly look like a member.
  const settingsReady = settings !== null && registeredUsers.length > 0;

  return (
    <div className="flex flex-col gap-6 pb-10">
      <BannerHeader
        title="Ayarlar"
        description="Klinik, kullanıcı ve sistem tercihlerinizi yönetin."
        breadcrumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: "Ayarlar", href: "/ayarlar" },
          ...(registeredUsers.length > 0 ? [{ label: activeTabMeta.label }] : []),
        ]}
        actions={
          isManager && <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleDiscard}
              disabled={!isDirty}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-border bg-neutral-surface hover:bg-neutral-soft text-xs font-semibold text-text-primary transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RotateCcw className="h-3.5 w-3.5 text-text-secondary" />
              Vazgeç
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || saving}
              className="disabled:cursor-not-allowed disabled:opacity-50 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-green-800 hover:bg-green-700 dark:bg-green-400 dark:hover:bg-green-500 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              Değişiklikleri Kaydet
            </button>
          </div>
        }
      />

      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* Left Settings Sub-Navigation */}
        <aside className="w-full lg:w-[248px] shrink-0 lg:sticky lg:top-24">
          <nav
            ref={navRef}
            aria-label="Ayarlar menüsü"
            className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible rounded-2xl border border-neutral-border bg-neutral-surface p-2 shadow-xs"
          >
            {registeredUsers.length === 0 && <SkeletonLines rows={6} className="w-full px-3" />}
            {registeredUsers.length > 0 && tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === shownTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer text-left",
                    isActive
                      ? "bg-green-800 dark:bg-green-400 text-white shadow-xs"
                      : "text-text-body hover:bg-neutral-soft hover:text-text-primary"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive
                        ? "text-white"
                        : "text-text-secondary"
                    )}
                  />
                  <span className="lg:truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Active Tab Content */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* Defaults must not be shown, or saved, as if they were the clinic's own settings. */}
          <LoadState {...clinicSettings.status} loading={!clinicSettings.status.error && !settingsReady} title="Ayarlar Yüklenemedi" skeleton={<SkeletonLines rows={8} />}>
          {settings && (<>
          {shownTab === "klinik" && (
            <KlinikBilgileriTab
              value={settings.clinic}
              onChange={(val) => updateSettings("clinic", val)}
            />
          )}
          {shownTab === "kullanicilar" && (
            <KullanicilarTab
              access={settings.access}
              onAccessChange={(val) => updateSettings("access", val)}
            />
          )}
          {shownTab === "bildirimler" && (
            <BildirimlerTab
              value={settings.notifications}
              saved={saved?.notifications ?? settings.notifications}
              onChange={(val) => updateSettings("notifications", val)}
            />
          )}
          {shownTab === "randevu" && (
            <RandevuAyarlariTab
              value={settings.appointments}
              onChange={(val) => updateSettings("appointments", val)}
            />
          )}
          {shownTab === "fatura" && (
            <FaturaOdemeTab
              value={settings.billing}
              onChange={(val) => updateSettings("billing", val)}
            />
          )}
          {shownTab === "tedavi" && (
            <TedaviFiyatTab />
          )}
          {shownTab === "ai" && (
            <AiDestekTab
              value={settings.ai}
              onChange={(val) => updateSettings("ai", val)}
            />
          )}
          {shownTab === "gorunum" && (
            <GorunumTab />
          )}
          {shownTab === "guvenlik" && (
            <GuvenlikTab
              isManager={isManager}
              idleLogout={settings.idleLogout}
              onIdleLogoutChange={(val) => updateSettings("idleLogout", val)}
              onNotify={showToast}
            />
          )}
          {shownTab === "yedekleme" && (
            <YedeklemeVeriTab
              onNotify={showToast}
            />
          )}
          </>)}
          </LoadState>
        </div>
      </div>
    </div>
  );
}

export default function AyarlarPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-xs text-text-secondary">
          Ayarlar yükleniyor...
        </div>
      }
    >
      <AyarlarContent />
    </Suspense>
  );
}
