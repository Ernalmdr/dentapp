"use client";

import React, { useState } from "react";
import { Monitor, Smartphone, Eye, EyeOff, LogOut, ShieldCheck, KeyRound } from "lucide-react";
import { IDLE_MINUTES, type IdleLogoutSettings } from "@/lib/settings-types";
import { toDayAndTime } from "@/lib/calendar-week";
import { toTrDate } from "@/lib/account-client";
import { useSessions } from "@/lib/sessions-client";
import {
  SettingsCard,
  SettingsToggleRow,
  SettingsField,
  settingsInputClass,
  settingsSelectClass,
} from "@/legacy-phone/components/settings/SettingsUI";
import { useModal } from "@/components/modals/ModalContext";
import { usePatientMask } from "@/lib/use-patient-mask";
import { AccessLogCard } from "@/legacy-phone/components/settings/AccessLogCard";
import { TwoFactorRow } from "@/legacy-phone/components/settings/TwoFactorRow";
import LoadState from "@/legacy-phone/components/ui/LoadState";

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
  const [masked, setMasked] = usePatientMask();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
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

  return (
    <div className="space-y-6">
      <SettingsCard icon={ShieldCheck} title="Giriş Güvenliği" description="Hesabınızın ve ekrandaki hasta bilgilerinin korunması.">
        <div className="mb-4">
          <TwoFactorRow onNotify={onNotify} />
          <SettingsToggleRow
            title="Hasta verilerini maskele"
            description="Hasta listesinde ve aramada T.C. kimlik ve telefon numaralarının ortasını gizler. Yalnızca bu tarayıcıda geçerlidir."
            checked={masked}
            onChange={setMasked}
            noBorder
          />
        </div>

        <div className="pt-3 border-t border-neutral-grid max-w-xs">
          <SettingsField label="Hareketsiz Kalınca Çıkış (Tüm Klinik)">
            <select
              value={idleLogout.minutes}
              disabled={!isManager}
              onChange={(e) => {
                const minutes = IDLE_MINUTES.find((m) => m === Number(e.target.value));
                if (minutes) onIdleLogoutChange({ minutes });
              }}
              className={settingsSelectClass}
            >
              {IDLE_MINUTES.map((m) => (
                <option key={m} value={m}>
                  {m < 60 ? `${m} dakika` : `${m / 60} saat`}
                </option>
              ))}
            </select>
          </SettingsField>
        </div>
      </SettingsCard>

      <SettingsCard
        icon={KeyRound}
        title="Şifre Değiştir"
        description="En az 8 karakter; harf ve rakam içermeli."
        action={
          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-white px-3 py-1.5 text-xs font-medium text-text-body hover:bg-neutral-bg transition-colors cursor-pointer"
          >
            {showPasswords ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Gizle
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Göster
              </>
            )}
          </button>
        }
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <SettingsField label="Mevcut Şifre">
              <input
                type={showPasswords ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className={settingsInputClass}
              />
            </SettingsField>
            <SettingsField label="Yeni Şifre">
              <input
                type={showPasswords ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="En az 8 karakter"
                autoComplete="new-password"
                className={settingsInputClass}
              />
            </SettingsField>
            <SettingsField label="Yeni Şifre (Tekrar)">
              <input
                type={showPasswords ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Şifreyi doğrulayın"
                autoComplete="new-password"
                className={settingsInputClass}
              />
            </SettingsField>
          </div>

          {passwordError && (
            <p className="text-xs font-medium text-status-danger-text">
              {passwordError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-green-800 dark:bg-green-400 px-4 py-2 text-xs font-medium text-white hover:bg-text-primary dark:hover:bg-green-400 transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Şifreyi Güncelle
            </button>
          </div>
        </form>
      </SettingsCard>

      <SettingsCard
        icon={Monitor}
        title="Aktif Oturumlar"
        description="Hesabınızın açık olduğu cihazlar. Tanımadığınız bir oturumu hemen kapatın."
        action={
          sessions.length > 1 && (
            <button
              type="button"
              onClick={handleTerminateOthers}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-white px-3 py-1.5 text-xs font-medium text-status-danger-text transition-colors hover:bg-neutral-bg cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Diğer Tüm Oturumları Kapat
            </button>
          )
        }
      >
        <div className="divide-y divide-neutral-grid">
          {!status.ready && <LoadState {...status} title="Oturumlar Yüklenemedi" size="row" />}
          {sessions.map((session) => {
            const DeviceIcon = session.device === "Bilgisayar" ? Monitor : Smartphone;
            const lastActive = session.lastActive.toISOString();

            return (
              <div
                key={session.token}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-soft text-green-800 dark:text-text-secondary">
                    <DeviceIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[13px] font-medium text-text-primary">
                      {session.device} · {session.browser}
                    </p>
                    <p className="text-xs text-text-secondary">
                      Son etkinlik: {toTrDate(lastActive)} {toDayAndTime(session.lastActive).time}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {session.isCurrent ? (
                    <span className="inline-flex items-center rounded-full bg-neutral-bg dark:bg-neutral-border px-2.5 py-1 text-[11px] font-medium text-status-success-text">
                      Şu an aktif
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleTerminateSession(session.token)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-white px-3 py-1.5 text-xs font-medium text-status-danger-text hover:bg-neutral-bg dark:hover:bg-event-red-bg transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Oturumu Kapat
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </SettingsCard>

      <AccessLogCard />
    </div>
  );
}
