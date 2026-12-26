"use client";

import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import { useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import { useLeaveWarning } from "@/lib/use-leave-warning";
import { countChanges } from "@/lib/count-changes";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { isManagerLabel } from "@/lib/permissions";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { useClinicSettings } from "@/lib/settings-client";
import { CLINIC_SETTINGS_KEYS, isClinicEmail } from "@/lib/settings-schema";
import type { AllClinicSettings, SettingsTabId } from "@/lib/settings-types";

import KlinikBilgileriTab from "@/components/settings/tabs/KlinikBilgileriTab";
import KullanicilarTab from "@/components/settings/tabs/KullanicilarTab";
import BildirimlerTab from "@/components/settings/tabs/BildirimlerTab";
import RandevuAyarlariTab from "@/components/settings/tabs/RandevuAyarlariTab";
import FaturaOdemeTab from "@/components/settings/tabs/FaturaOdemeTab";
import TedaviFiyatTab from "@/components/settings/tabs/TedaviFiyatTab";
import AiDestekTab from "@/components/settings/tabs/AiDestekTab";
import RontgenTab from "@/components/settings/tabs/RontgenTab";
import GorunumTab from "@/components/settings/tabs/GorunumTab";
import { IDLE_MINUTES_KEY } from "@/lib/idle-logout";
import GuvenlikTab from "@/components/settings/tabs/GuvenlikTab";
import YedeklemeVeriTab from "@/components/settings/tabs/YedeklemeVeriTab";
import SaveBar from "@/components/ui/SaveBar";
import { settingsSelectClass } from "@/components/settings/SettingsUI";
import LoadState from "@/components/ui/LoadState";

interface NavTabItem {
  id: SettingsTabId;
  label: string;
  /** Shown under the page title. */
  description: string;
}

const SETTINGS_TABS: NavTabItem[] = [
  { id: "klinik", label: "Klinik Bilgileri", description: "Kliniğinizin belgelerde görünen bilgileri ve çalışma saatleri." },
  { id: "kullanicilar", label: "Kullanıcılar ve Yetkiler", description: "Ekibinizi yönetin, kimin neyi görebileceğini belirleyin." },
  { id: "bildirimler", label: "Bildirimler", description: "Hangi olayların hangi kanaldan bildirileceğini klinik genelinde belirleyin." },
  { id: "randevu", label: "Randevu Ayarları", description: "Randevu süreleri, hatırlatmalar ve randevu türleri." },
  { id: "fatura", label: "Fatura ve Ödeme", description: "Yeni faturaların varsayılanları, ödeme yöntemleri ve hekim hakedişi." },
  { id: "tedavi", label: "Tedavi ve Fiyat Listesi", description: "Tedavileriniz, fiyatları ve tarifeler." },
  { id: "rontgen", label: "Röntgen Bağlantısı", description: "Klinikteki röntgen bilgisayarından gelen filmler." },
  ...(SHOW_SIMULATIONS ? [{ id: "ai", label: "AI Destek", description: "Yapay zeka özelliklerini kliniğinize göre açıp kapatın." } satisfies NavTabItem] : []),
  { id: "gorunum", label: "Görünüm", description: "Bu tarayıcıdaki tema ve görünüm tercihleriniz." },
  { id: "guvenlik", label: "Güvenlik", description: "Hesabınızın ve kliniğinizin güvenlik ayarları." },
  { id: "yedekleme", label: "Yedekleme ve Veri", description: "Klinik verilerinizi dışa aktarın." },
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

  // Clinic-wide tabs are saved with the bar at the foot of the page; unsaved edits are kept as a draft.
  // The personal ones (Görünüm, hasta verilerini maskeleme) apply to this browser at once.
  const clinicSettings = useClinicSettings();
  const saved = clinicSettings.settings;
  const [draft, setDraft] = useState<AllClinicSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const settings = draft ?? saved;
  const changes = draft ? countChanges(saved, draft) : 0;
  const isDirty = changes > 0;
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

  const updateSettings = <K extends keyof AllClinicSettings>(key: K, val: AllClinicSettings[K]) => {
    setSaveError(null);
    setDraft((prev) => {
      const base = prev ?? saved;
      return base && { ...base, [key]: val };
    });
  };

  const handleSave = async () => {
    if (!draft || !saved) return;
    const changed = CLINIC_SETTINGS_KEYS.filter((key) => JSON.stringify(draft[key]) !== JSON.stringify(saved[key]));
    if (changed.includes("clinic") && !isClinicEmail(draft.clinic.email)) {
      handleTabChange("klinik");
      setSaveError("Klinik e-postası geçerli değil. Düzeltip yeniden kaydedin.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await Promise.all(changed.map((key) => clinicSettings.save(key, draft[key])));
      // This browser applies the new period at once; the others read it when they next load the app.
      localStorage.setItem(IDLE_MINUTES_KEY, String(draft.idleLogout.minutes));
      setDraft(null);
      showToast("Ayarlar kaydedildi.", "success");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Ayarlar kaydedilirken bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setSaveError(null);
    setDraft(null);
    showToast("Kaydedilmemiş değişiklikler geri alındı.", "info");
  };

  const activeTabMeta = tabs.find((t) => t.id === activeTab) ?? tabs[0];
  const shownTab = activeTabMeta.id;
  const tabsReady = registeredUsers.length > 0;
  // The role comes with the staff list; until then a manager would briefly look like a member.
  const settingsReady = settings !== null && tabsReady;

  return (
    <div className="flex flex-col gap-8 pb-10">
      <BannerHeader
        title={tabsReady ? activeTabMeta.label : "Ayarlar"}
        description={tabsReady ? activeTabMeta.description : "Klinik, kullanıcı ve sistem tercihlerinizi yönetin."}
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Ayarlar", href: "/ayarlar" }, ...(tabsReady ? [{ label: activeTabMeta.label }] : [])]}
      />

      <div className="flex flex-col items-start gap-8 lg:flex-row lg:gap-11">
        <div className="w-full shrink-0 lg:sticky lg:top-24 lg:w-[212px]">
          {tabsReady ? (
            <>
              <select aria-label="Ayarlar bölümü" value={shownTab} onChange={(e) => handleTabChange(e.target.value as SettingsTabId)} className={cn(settingsSelectClass, "h-12 text-sm font-semibold lg:hidden")}>
                {tabs.map((tab) => (
                  <option key={tab.id} value={tab.id}>
                    {tab.label}
                  </option>
                ))}
              </select>
              <nav aria-label="Ayarlar menüsü" className="hidden border-l border-neutral-border-strong lg:block">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    aria-current={tab.id === shownTab ? "page" : undefined}
                    className={cn(
                      "-ml-px block w-full cursor-pointer border-l-2 py-2.5 pl-4.5 text-left text-sm transition-colors",
                      tab.id === shownTab
                        ? "border-green-800 font-semibold text-text-primary dark:border-green-400"
                        : "border-transparent text-text-body hover:text-text-primary",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </>
          ) : (
            <SkeletonLines rows={6} className="w-full" />
          )}
        </div>

        <div className="w-full min-w-0 flex-1">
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
              earnings={settings.earnings}
              onEarningsChange={(val) => updateSettings("earnings", val)}
            />
          )}
          {shownTab === "tedavi" && (
            <TedaviFiyatTab />
          )}
          {shownTab === "rontgen" && <RontgenTab />}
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

      {isDirty && <SaveBar message={`Kaydedilmemiş ${changes} değişiklik var`} saving={saving} error={saveError} onSave={handleSave} onDiscard={handleDiscard} />}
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
