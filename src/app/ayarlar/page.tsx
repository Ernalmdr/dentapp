"use client";

import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import React, { useState, useCallback, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import { cn } from "@/lib/utils";
import { useLocalStorageState } from "@/lib/use-local-storage";
import { useClinicSettings } from "@/lib/settings-client";
import { CLINIC_SETTINGS_KEYS } from "@/lib/settings-schema";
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
  Plug,
  Save,
  RotateCcw,
} from "lucide-react";
import {
  AllClinicSettings,
  DEFAULT_SETTINGS,
  SettingsTabId,
} from "@/lib/settings-types";

import KlinikBilgileriTab from "@/components/settings/tabs/KlinikBilgileriTab";
import KullanicilarTab from "@/components/settings/tabs/KullanicilarTab";
import BildirimlerTab from "@/components/settings/tabs/BildirimlerTab";
import RandevuAyarlariTab from "@/components/settings/tabs/RandevuAyarlariTab";
import FaturaOdemeTab from "@/components/settings/tabs/FaturaOdemeTab";
import TedaviFiyatTab from "@/components/settings/tabs/TedaviFiyatTab";
import AiDestekTab from "@/components/settings/tabs/AiDestekTab";
import GorunumTab from "@/components/settings/tabs/GorunumTab";
import { IDLE_MINUTES_KEY } from "@/lib/idle-logout";
import GuvenlikTab from "@/components/settings/tabs/GuvenlikTab";
import YedeklemeVeriTab from "@/components/settings/tabs/YedeklemeVeriTab";
import EntegrasyonlarTab from "@/components/settings/tabs/EntegrasyonlarTab";
import LoadState from "@/components/ui/LoadState";

const STORAGE_KEY = "dentapp_clinic_settings_v2";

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
  { id: "entegrasyonlar", label: "Entegrasyonlar", icon: Plug },
];

function parseStoredSettings(raw: string): AllClinicSettings {
  const parsed = JSON.parse(raw) as Partial<AllClinicSettings>;
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    clinic: { ...DEFAULT_SETTINGS.clinic, ...parsed.clinic },
    usersAndRoles: { ...DEFAULT_SETTINGS.usersAndRoles, ...parsed.usersAndRoles },
    notifications: { ...DEFAULT_SETTINGS.notifications, ...parsed.notifications },
    appointments: { ...DEFAULT_SETTINGS.appointments, ...parsed.appointments },
    billing: { ...DEFAULT_SETTINGS.billing, ...parsed.billing },
    treatments: { ...DEFAULT_SETTINGS.treatments, ...parsed.treatments },
    ai: { ...DEFAULT_SETTINGS.ai, ...parsed.ai },
    appearance: { ...DEFAULT_SETTINGS.appearance, ...parsed.appearance },
    security: { ...DEFAULT_SETTINGS.security, ...parsed.security },
    idleLogout: { ...DEFAULT_SETTINGS.idleLogout, ...parsed.idleLogout },
    backup: { ...DEFAULT_SETTINGS.backup, ...parsed.backup },
    integrations: parsed.integrations ?? DEFAULT_SETTINGS.integrations,
  };
}

function AyarlarContent() {
  const { showToast } = useModal();
  const searchParams = useSearchParams();
  const router = useRouter();

  const tabParam = searchParams.get("tab") as SettingsTabId | null;
  const isValidTab = SETTINGS_TABS.some((t) => t.id === tabParam);
  const [activeTab, setActiveTab] = useState<SettingsTabId>(
    isValidTab && tabParam ? tabParam : "klinik"
  );

  // Clinic-wide tabs are saved on the server; personal ones (Görünüm) and tabs not yet
  // connected to real data stay in localStorage. Unsaved edits are kept as a draft on top.
  const [localSnapshot, setLocalSnapshot] = useLocalStorageState<AllClinicSettings>(
    STORAGE_KEY,
    DEFAULT_SETTINGS,
    parseStoredSettings
  );
  const clinicSettings = useClinicSettings();
  const savedSnapshot = useMemo<AllClinicSettings>(
    () => (clinicSettings.settings ? { ...localSnapshot, ...clinicSettings.settings } : localSnapshot),
    [localSnapshot, clinicSettings.settings]
  );
  const [draft, setDraft] = useState<AllClinicSettings | null>(null);
  const settings = draft ?? savedSnapshot;
  const isDirty = draft !== null;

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

  const updateSettings = useCallback(
    <K extends keyof AllClinicSettings>(key: K, val: AllClinicSettings[K]) => {
      setDraft((prev) => ({ ...(prev ?? savedSnapshot), [key]: val }));
    },
    [savedSnapshot]
  );

  const handleSave = async () => {
    const changed = CLINIC_SETTINGS_KEYS.filter(
      (key) => JSON.stringify(settings[key]) !== JSON.stringify(savedSnapshot[key])
    );
    try {
      await Promise.all(changed.map((key) => clinicSettings.save(key, settings[key])));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Ayarlar kaydedilirken bir hata oluştu.", "error");
      return;
    }
    // This browser applies the new period at once; the others read it when they next load the app.
    localStorage.setItem(IDLE_MINUTES_KEY, String(settings.idleLogout.minutes));
    if (setLocalSnapshot(settings)) {
      setDraft(null);
      showToast("✓ Ayarlar başarıyla kaydedildi.", "success");
    } else {
      showToast("Ayarlar kaydedilirken bir hata oluştu.", "error");
    }
  };

  const handleDiscard = () => {
    setDraft(null);
    showToast("Kaydedilmemiş değişiklikler geri alındı.", "info");
  };

  const activeTabMeta =
    SETTINGS_TABS.find((t) => t.id === activeTab) ?? SETTINGS_TABS[0];

  return (
    <div className="flex flex-col gap-6 pb-10">
      <BannerHeader
        title="Ayarlar"
        description="Klinik, kullanıcı ve sistem tercihlerinizi yönetin."
        breadcrumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: "Ayarlar", href: "/ayarlar" },
          { label: activeTabMeta.label },
        ]}
        actions={
          <div className="flex items-center gap-2.5">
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
              disabled={!clinicSettings.status.ready}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-green-800 hover:bg-green-700 dark:bg-green-400 dark:hover:bg-green-500 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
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
            aria-label="Ayarlar menüsü"
            className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible rounded-2xl border border-neutral-border bg-neutral-surface p-2 shadow-xs"
          >
            {SETTINGS_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer text-left",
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
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Active Tab Content */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* Defaults must not be shown, or saved, as if they were the clinic's own settings. */}
          <LoadState {...clinicSettings.status} title="Ayarlar Yüklenemedi">
            {activeTab === "klinik" && (
              <KlinikBilgileriTab
                value={settings.clinic}
                onChange={(val) => updateSettings("clinic", val)}
              />
            )}
            {activeTab === "kullanicilar" && (
              <KullanicilarTab
                access={settings.access}
                onAccessChange={(val) => updateSettings("access", val)}
              />
            )}
            {activeTab === "bildirimler" && (
              <BildirimlerTab
                value={settings.notifications}
                saved={savedSnapshot.notifications}
                onChange={(val) => updateSettings("notifications", val)}
              />
            )}
            {activeTab === "randevu" && (
              <RandevuAyarlariTab
                value={settings.appointments}
                onChange={(val) => updateSettings("appointments", val)}
              />
            )}
            {activeTab === "fatura" && (
              <FaturaOdemeTab
                value={settings.billing}
                onChange={(val) => updateSettings("billing", val)}
              />
            )}
            {activeTab === "tedavi" && (
              <TedaviFiyatTab />
            )}
            {activeTab === "ai" && (
              <AiDestekTab
                value={settings.ai}
                onChange={(val) => updateSettings("ai", val)}
              />
            )}
            {activeTab === "gorunum" && (
              <GorunumTab
                value={settings.appearance}
                onChange={(val) => updateSettings("appearance", val)}
              />
            )}
            {activeTab === "guvenlik" && (
              <GuvenlikTab
                value={settings.security}
                onChange={(val) => updateSettings("security", val)}
                idleLogout={settings.idleLogout}
                onIdleLogoutChange={(val) => updateSettings("idleLogout", val)}
                onNotify={showToast}
              />
            )}
            {activeTab === "yedekleme" && (
              <YedeklemeVeriTab
                value={settings.backup}
                onChange={(val) => updateSettings("backup", val)}
                onNotify={showToast}
              />
            )}
            {activeTab === "entegrasyonlar" && (
              <EntegrasyonlarTab
                value={settings.integrations}
                onChange={(val) => updateSettings("integrations", val)}
                onNotify={showToast}
              />
            )}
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
