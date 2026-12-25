"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronRight, Laptop, Lock, LogOut, ShieldCheck, Smartphone, Tablet } from "lucide-react";
import { IDLE_MINUTES, type IdleLogoutSettings } from "@/lib/settings-types";
import { authClient } from "@/lib/auth-client";
import { DEMO_EMAIL } from "@/lib/demo";
import { toDayAndTime, toTrDate } from "@/lib/calendar-week";
import { useSessions } from "@/lib/sessions-client";
import { usePatientMask } from "@/lib/use-patient-mask";
import { cn } from "@/lib/utils";
import { AuthField, PasswordStrengthLabel } from "@/components/auth/AuthUI";
import { useModal } from "@/components/modals/ModalContext";
import { SettingsSection, SettingsToggleRow } from "@/components/settings/SettingsUI";
import { TwoFactorPanel } from "@/components/settings/TwoFactorPanel";
import { dangerOutlineButton, outlineButton, outlineButtonSmall, primaryButton } from "@/components/ui/button-styles";
import LoadState from "@/components/ui/LoadState";

const DEVICE_ICONS = { Telefon: Smartphone, Tablet, Bilgisayar: Laptop };

const VIEWS = [
  { id: "account", label: "Hesabım" },
  { id: "clinic", label: "Klinik Güvenliği" },
] as const;

const idleLabel = (minutes: number) => (minutes < 60 ? `${minutes} dakika` : `${minutes / 60} saat`);

interface GuvenlikTabProps {
  isManager: boolean;
  idleLogout: IdleLogoutSettings;
  onIdleLogoutChange: (val: IdleLogoutSettings) => void;
  onNotify?: (msg: string, type?: "success" | "info" | "error") => void;
}

export default function GuvenlikTab({
  isManager,
  idleLogout,
  onIdleLogoutChange,
  onNotify,
}: GuvenlikTabProps) {
  const { confirm } = useModal();
  const { data: session } = authClient.useSession();
  const isDemo = session?.user.email === DEMO_EMAIL;
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("account");
  const [masked, setMasked] = usePatientMask();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const { sessions, status, revokeSession, revokeOtherSessions, changePassword } = useSessions();

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      const msg = "Lütfen tüm şifre alanlarını doldurun.";
      setPasswordError(msg);
      onNotify?.(msg, "error");
      return;
    }

    if (
      newPassword.length < 8 ||
      !/[a-zA-Z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      const msg = "Yeni şifre en az 8 karakter olmalı, harf ve rakam içermelidir.";
      setPasswordError(msg);
      onNotify?.(msg, "error");
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = "Yeni şifreler birbiriyle eşleşmiyor.";
      setPasswordError(msg);
      onNotify?.(msg, "error");
      return;
    }

    try {
      await changePassword(currentPassword, newPassword);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Şifre güncellenemedi.";
      setPasswordError(msg);
      onNotify?.(msg, "error");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    onNotify?.("Şifreniz başarıyla güncellendi.", "success");
  };

  const handleTerminateSession = async (token: string) => {
    const target = sessions.find((s) => s.token === token);
    try {
      await revokeSession(token);
      if (target) onNotify?.(`${target.device} (${target.browser}) oturumu kapatıldı.`, "info");
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : "Oturum kapatılamadı.", "error");
    }
  };

  const handleTerminateOthers = async () => {
    const ok = await confirm({
      title: "Diğer Oturumlar Kapatılsın mı?",
      description: "Bu cihaz dışındaki tüm cihazlarda yeniden giriş yapmak gerekir.",
      confirmLabel: "Oturumları Kapat",
    });
    if (!ok) return;
    try {
      await revokeOtherSessions();
      onNotify?.("Diğer tüm oturumlar kapatıldı.", "info");
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : "Oturumlar kapatılamadı.", "error");
    }
  };

  const banner = isDemo
    ? { icon: Lock, title: "Ortak demo hesabı", text: "Bu hesabı herkes kullanır; şifre değişikliği ve iki adımlı doğrulama kapalıdır. Gerçek hesaplarda iki adımlı doğrulama zorunludur." }
    : { icon: ShieldCheck, title: "Hesabınız iki adımla korunuyor", text: status.ready ? `${sessions.length} cihazda açık oturumunuz var.` : "Girişte şifrenizin yanında bir doğrulama kodu istenir." };

  const accountPanel = (
    <>
      <div className="mb-9 flex flex-col gap-4 rounded-3xl bg-green-800 px-6 py-6 text-white sm:flex-row sm:items-center sm:gap-6 sm:px-8 sm:py-7">
        <banner.icon className="h-9 w-9 shrink-0" strokeWidth={1.5} />
        <div>
          <h2 className="font-serif text-3xl leading-tight">{banner.title}</h2>
          <p className="mt-1 text-sm text-white/80">{banner.text}</p>
        </div>
      </div>

      <div className="grid gap-x-14 gap-y-10 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-10">
          <SettingsSection title="Açık Oturumlar" description="Hesabınızın açık olduğu cihazlar. Tanımadığınız bir oturumu hemen kapatın.">
            {!status.ready && <LoadState {...status} title="Oturumlar Yüklenemedi" size="row" />}
            <ul className="divide-y divide-neutral-border">
              {sessions.map((session) => {
                const DeviceIcon = DEVICE_ICONS[session.device];
                return (
                  <li key={session.token} className="flex items-start gap-3.5 py-4 first:pt-0">
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                        session.isCurrent ? "bg-status-success-bg text-status-success-text" : "bg-neutral-track text-text-secondary",
                      )}
                    >
                      <DeviceIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1 text-[13px]">
                      <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-text-primary">
                        {session.device}
                        {session.isCurrent && <span className="rounded-full bg-status-success-bg px-2 py-0.5 text-[11px] text-status-success-text">Bu Cihaz</span>}
                      </p>
                      <p className="text-text-secondary">{session.browser}</p>
                      {session.isCurrent ? (
                        <p className="mt-1 font-semibold text-status-success-text">Şu an aktif</p>
                      ) : (
                        <p className="mt-1 text-text-body">
                          Son etkinlik: {toTrDate(session.lastActive.toISOString())} {toDayAndTime(session.lastActive).time}
                        </p>
                      )}
                    </div>
                    {!session.isCurrent && (
                      <button type="button" onClick={() => handleTerminateSession(session.token)} className={outlineButtonSmall}>
                        Oturumu Kapat
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {sessions.length > 1 && (
              <button type="button" onClick={handleTerminateOthers} className={cn(dangerOutlineButton, "mt-2 w-full sm:w-auto")}>
                <LogOut className="h-4 w-4" />
                Diğer Tüm Oturumları Kapat
              </button>
            )}
          </SettingsSection>

          <section>
            <h2 className="font-serif text-2xl leading-tight text-text-primary">Hareketsiz Kalınca Çıkış</h2>
            <p className="mt-1 text-sm text-text-secondary">Hareketsiz kalan ekranlarda hasta verisi görünmesin.</p>
            <p className="mt-3 font-serif text-3xl text-text-primary">{idleLabel(idleLogout.minutes)}</p>
            <p className="mt-2 max-w-md text-[13px] text-text-secondary">
              Bu süre boyunca işlem yapılmazsa oturumunuz kapanır. Süre dolmadan 1 dakika önce uyarı gösterilir.{" "}
              {isManager ? "Süreyi Klinik Güvenliği sekmesinden değiştirebilirsiniz." : "Süreyi klinik sahibi ve yöneticiler belirler."}
            </p>
          </section>

          <section>
            <h2 className="mb-1 font-serif text-2xl leading-tight text-text-primary">Ekrandaki Hasta Bilgileri</h2>
            <SettingsToggleRow
              title="Hasta verilerini maskele"
              description="Hasta listesinde ve aramada T.C. kimlik ve telefon numaralarının ortasını gizler. Yalnızca bu tarayıcıda geçerlidir."
              checked={masked}
              onChange={setMasked}
              noBorder
            />
          </section>
        </div>

        {!isDemo && (
          <div className="space-y-10">
            <SettingsSection title="Şifre Değiştir" description="En az 8 karakter; harf ve rakam içermeli.">
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <AuthField label="Mevcut Şifre" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
                <AuthField
                  label="Yeni Şifre"
                  labelAside={<PasswordStrengthLabel password={newPassword} />}
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <AuthField
                  label="Yeni Şifre Tekrarı"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  error={passwordError}
                />
                <button type="submit" className={primaryButton}>
                  Şifreyi Güncelle
                </button>
              </form>
            </SettingsSection>
            <TwoFactorPanel onNotify={onNotify} />
          </div>
        )}
      </div>
    </>
  );

  if (!isManager) return accountPanel;

  return (
    <>
      <div role="tablist" aria-label="Güvenlik" className="mb-7 inline-flex rounded-xl bg-neutral-track p-1">
        {VIEWS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={cn(
              "h-9 cursor-pointer rounded-lg px-4 text-[13px] font-semibold transition-colors",
              view === id ? "bg-neutral-white text-text-primary shadow-xs" : "text-text-secondary hover:text-text-primary",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {view === "account" ? (
        accountPanel
      ) : (
        <div className="space-y-10">
          <SettingsSection title="Hareketsiz Kalınca Çıkış" description="Bu süre boyunca işlem yapılmazsa tüm kullanıcıların oturumu kapanır.">
            <div role="radiogroup" aria-label="Hareketsiz kalınca çıkış süresi" className="flex flex-wrap gap-2.5">
              {IDLE_MINUTES.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  role="radio"
                  aria-checked={idleLogout.minutes === minutes}
                  onClick={() => onIdleLogoutChange({ minutes })}
                  className={cn(
                    "min-w-32 cursor-pointer rounded-2xl border px-5 py-3.5 text-left font-serif text-2xl transition-colors",
                    idleLogout.minutes === minutes
                      ? "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400"
                      : "border-neutral-border bg-neutral-surface text-text-primary hover:border-neutral-border-strong",
                  )}
                >
                  {idleLabel(minutes)}
                </button>
              ))}
            </div>
          </SettingsSection>
          <SettingsSection
            title="Erişim Kayıtları"
            description="Hasta kayıtlarını kimin, ne zaman görüntülediği ve klinik verisinde yapılan tüm değişiklikler. Kayıtlar 2 yıl saklanır."
            action={
              <Link href="/ayarlar/erisim-kayitlari" className={outlineButton}>
                Kayıtları Aç
                <ChevronRight className="h-4 w-4" />
              </Link>
            }
          >
            <p className="flex items-start gap-2.5 text-[13px] text-text-secondary">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              İki adımlı doğrulama klinikteki tüm hesaplarda zorunludur; kurmayan kullanıcı hasta verilerine erişemez.
            </p>
          </SettingsSection>
        </div>
      )}
    </>
  );
}
