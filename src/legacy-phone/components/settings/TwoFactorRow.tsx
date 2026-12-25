"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { KeyRound, RefreshCw } from "lucide-react";
import { authClient, fetchTwoFactorStatus, unwrap } from "@/lib/auth-client";
import { DEMO_EMAIL } from "@/lib/demo";
import { TWO_FACTOR_SETUP_PATH, type TwoFactorStatus } from "@/lib/two-factor";
import { settingsInputClass } from "@/legacy-phone/components/settings/SettingsUI";

const METHOD_TEXT = {
  app: "Girişte doğrulayıcı uygulamadaki kod istenir.",
  email: "Girişte e-postanıza gönderilen kod istenir.",
};

const rowButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-white px-3 py-1.5 text-xs font-medium text-text-body hover:bg-neutral-bg transition-colors cursor-pointer";

/** Ayarlar > Güvenlik: 2FA method (mandatory, so it can be changed but not turned off) and fresh backup codes. */
export function TwoFactorRow({ onNotify }: { onNotify?: (msg: string, type?: "success" | "info" | "error") => void }) {
  const { data: session } = authClient.useSession();
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const userId = session?.user.id;
  const isDemo = session?.user.email === DEMO_EMAIL;

  useEffect(() => {
    if (!userId || isDemo) return;
    fetchTwoFactorStatus().then(setStatus).catch(() => setStatus(null));
  }, [userId, isDemo]);

  const regenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Accounts that chose e-mailed codes before they came with backup codes have none to replace yet.
      const data =
        status?.hasBackupCodes === false
          ? await unwrap(authClient.twoFactor.enable({ password }))
          : await unwrap(authClient.twoFactor.generateBackupCodes({ password }));
      if ("backupCodes" in data) setCodes(data.backupCodes);
      setStatus((s) => s && { ...s, hasBackupCodes: true });
      setAsking(false);
      setPassword("");
      onNotify?.("Yeni yedek kodlar oluşturuldu. Varsa eskileri artık geçersiz.", "success");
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
              : `Tüm hesaplarda zorunlu. ${status?.method ? METHOD_TEXT[status.method] : ""}`}
            {status?.hasBackupCodes === false && " Henüz yedek kodunuz yok, oluşturmanızı öneririz."}
          </p>
        </div>
        {!isDemo && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-status-success-bg px-2.5 py-1 text-[11px] font-medium text-status-success-text">
              Etkin
            </span>
            {(status?.method === "email" || (status?.method === "app" && status.emailAvailable)) && (
              <Link href={TWO_FACTOR_SETUP_PATH} className={rowButton}>
                <RefreshCw className="h-3.5 w-3.5" />
                Yöntemi Değiştir
              </Link>
            )}
            <button type="button" onClick={() => setAsking((v) => !v)} className={rowButton}>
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
