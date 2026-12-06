"use client";

import React, { useState } from "react";
import { KeyRound } from "lucide-react";
import { authClient, unwrap } from "@/lib/auth-client";
import { DEMO_EMAIL } from "@/lib/demo";
import { settingsInputClass } from "@/components/settings/SettingsUI";

/** Ayarlar > Güvenlik: 2FA status (mandatory, so no switch) and fresh backup codes. */
export function TwoFactorRow({ onNotify }: { onNotify?: (msg: string, type?: "success" | "info" | "error") => void }) {
  const { data: session } = authClient.useSession();
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const isDemo = session?.user.email === DEMO_EMAIL;

  const regenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { backupCodes } = await unwrap(authClient.twoFactor.generateBackupCodes({ password }));
      setCodes(backupCodes);
      setAsking(false);
      setPassword("");
      onNotify?.("Yeni yedek kodlar oluşturuldu; eskileri artık geçersiz.", "success");
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : "Yedek kodlar oluşturulamadı.", "error");
    }
  };

  return (
    <div className="py-3 border-b border-neutral-grid space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-text-primary">İki adımlı doğrulama</p>
          <p className="text-xs text-text-secondary">
            {isDemo
              ? "Ortak demo hesabında kapalı. Gerçek hesaplarda zorunludur."
              : "Tüm hesaplarda zorunlu. Girişte doğrulayıcı uygulamadaki ya da e-postanıza gelen kod istenir."}
          </p>
        </div>
        {!isDemo && (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-status-success-bg px-2.5 py-1 text-[11px] font-medium text-status-success-text">
              Etkin
            </span>
            <button
              type="button"
              onClick={() => setAsking((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-white px-3 py-1.5 text-xs font-medium text-text-body hover:bg-neutral-bg transition-colors cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Yeni Yedek Kodlar
            </button>
          </div>
        )}
      </div>
      {asking && (
        <form onSubmit={regenerate} className="flex flex-col sm:flex-row gap-2 max-w-md">
          <input
            type="password"
            required
            autoComplete="current-password"
            placeholder="Şifreniz"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={settingsInputClass}
          />
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-green-800 dark:bg-green-400 px-4 py-2 text-xs font-medium text-white hover:bg-text-primary transition-colors cursor-pointer"
          >
            Oluştur
          </button>
        </form>
      )}
      {codes && (
        <div className="rounded-xl border border-neutral-border bg-neutral-white p-3">
          <p className="text-xs text-text-secondary mb-2">Bu kodları güvenli bir yerde saklayın; bir daha gösterilmeyecek.</p>
          <pre className="grid grid-cols-2 sm:grid-cols-5 gap-x-4 gap-y-1 text-xs text-text-primary">
            {codes.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </pre>
        </div>
      )}
    </div>
  );
}
