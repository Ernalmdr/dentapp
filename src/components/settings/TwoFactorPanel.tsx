"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { authClient, fetchTwoFactorStatus, unwrap } from "@/lib/auth-client";
import { TWO_FACTOR_SETUP_PATH, type TwoFactorStatus } from "@/lib/two-factor";
import { cn } from "@/lib/utils";
import { SettingsSection, settingsInputClass } from "@/components/settings/SettingsUI";
import { outlineButton, primaryButton } from "@/components/ui/button-styles";

const METHOD_LABELS = { app: "Doğrulayıcı Uygulama", email: "E-posta Kodu" };

/** Ayarlar > Güvenlik: 2FA method (mandatory, so it can be changed but not turned off) and fresh backup codes. */
export function TwoFactorPanel({ onNotify }: { onNotify?: (msg: string, type?: "success" | "info" | "error") => void }) {
  const { data: session } = authClient.useSession();
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;
    fetchTwoFactorStatus().then(setStatus).catch(() => setStatus(null));
  }, [userId]);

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

  const canChangeMethod = status?.method === "email" || (status?.method === "app" && status.emailAvailable);

  return (
    <SettingsSection title="İki Adımlı Doğrulama" description="Hasta verilerini korumak için tüm kullanıcılar için zorunludur; kapatılamaz.">
      <dl className="-mt-2 divide-y divide-neutral-border text-sm">
        <PanelRow label="Durum">
          <span className="inline-flex items-center gap-1 rounded-full bg-status-success-bg px-2.5 py-1 text-xs font-semibold text-status-success-text">
            <ShieldCheck className="h-3.5 w-3.5" />
            Etkin
          </span>
        </PanelRow>
        {status?.method && <PanelRow label="Doğrulama Yöntemi">{METHOD_LABELS[status.method]}</PanelRow>}
        {status && (
          <PanelRow label="Yedek Kodlar">
            {status.hasBackupCodes ? "Oluşturuldu" : <span className="text-status-warning-text">Henüz yok, oluşturmanızı öneririz</span>}
          </PanelRow>
        )}
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        {canChangeMethod && (
          <Link href={TWO_FACTOR_SETUP_PATH} className={outlineButton}>
            Yöntemi Değiştir
          </Link>
        )}
        <button type="button" onClick={() => setAsking((v) => !v)} aria-expanded={asking} className={outlineButton}>
          Yeni Yedek Kodlar
        </button>
      </div>
      {asking && (
        <form onSubmit={regenerate} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="password"
            required
            autoFocus
            autoComplete="current-password"
            aria-label="Şifreniz"
            placeholder="Şifreniz"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={settingsInputClass}
          />
          <button type="submit" className={cn(primaryButton, "h-10 shrink-0")}>
            Oluştur
          </button>
        </form>
      )}
      {codes && (
        <div className="mt-4 rounded-2xl border border-neutral-border bg-neutral-surface p-5">
          <p className="mb-3 text-[13px] text-text-secondary">Bu kodları güvenli bir yerde saklayın; bir daha gösterilmeyecek.</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-sm text-text-primary">
            {codes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}
    </SettingsSection>
  );
}

function PanelRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="shrink-0 text-text-secondary">{label}</dt>
      <dd className="text-right font-semibold text-text-primary">{children}</dd>
    </div>
  );
}
