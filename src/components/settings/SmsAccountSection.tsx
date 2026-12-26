"use client";

import { useState } from "react";
import { useModal } from "@/components/modals/ModalContext";
import { SettingsField, SettingsSection, settingsInputClass } from "@/components/settings/SettingsUI";
import LoadState from "@/components/ui/LoadState";
import { dangerOutlineButton, primaryButton } from "@/components/ui/button-styles";
import { api, json } from "@/lib/api-client";
import { timeAgo } from "@/lib/notifications";
import type { SmsAccount, SmsAccountState } from "@/lib/sms";
import type { LoadStatus } from "@/lib/use-resource";

interface SmsAccountSectionProps {
  state: SmsAccountState | null;
  status: LoadStatus;
  onChange: (state: SmsAccountState) => void;
}

/** Ayarlar > Randevu Ayarları > SMS Hesabı: the clinic's own Netgsm account. Saved at once, not with the page's save bar. */
export default function SmsAccountSection({ state, status, onChange }: SmsAccountSectionProps) {
  return (
    <SettingsSection
      title="SMS Hesabı"
      description="Hatırlatmalar kliniğin kendi Netgsm hesabından, kliniğin gönderici adıyla gider. SMS paketini Netgsm'den siz alırsınız."
    >
      <LoadState {...status} title="SMS Hesabı Yüklenemedi">
        {state &&
          (state.account ? (
            <ConnectedAccount account={state.account} onDisconnected={() => onChange({ ...state, account: null })} />
          ) : state.available ? (
            <ConnectForm onConnected={onChange} />
          ) : (
            <p className="text-sm text-text-secondary">Demo klinikte SMS hesabı bağlanamaz.</p>
          ))}
      </LoadState>
    </SettingsSection>
  );
}

function ConnectedAccount({ account, onDisconnected }: { account: SmsAccount; onDisconnected: () => void }) {
  const { showToast, confirm } = useModal();

  const handleDisconnect = async () => {
    const ok = await confirm({
      title: "Bağlantı Kesilsin mi?",
      record: { name: account.header, detail: "Netgsm hesabı" },
      description: "Hastalara SMS hatırlatması gitmez. Yeniden bağlamak için API şifresi gerekir.",
      confirmLabel: "Bağlantıyı Kes",
    });
    if (!ok) return;
    try {
      await api<void>("/api/sms-account", json("DELETE"));
      onDisconnected();
      showToast("SMS hesabının bağlantısı kesildi.", "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Bağlantı kesilemedi.", "error");
    }
  };

  const lastRun = account.lastRunAt && timeAgo(account.lastRunAt);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-y border-neutral-border py-4">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-text-primary">{account.header}</p>
        <p className="text-xs tabular-nums text-text-secondary">Abone no: {account.username}</p>
        {account.lastError ? (
          <p className="mt-1 text-xs text-status-danger-text">
            Son gönderim başarısız ({lastRun}): {account.lastError}
          </p>
        ) : (
          <p className="text-xs text-text-secondary">{lastRun ? `Son gönderim: ${lastRun}, ${account.lastSentCount} hatırlatma` : "Henüz hatırlatma gönderilmedi"}</p>
        )}
      </div>
      <button type="button" onClick={handleDisconnect} className={dangerOutlineButton}>
        Bağlantıyı Kes
      </button>
    </div>
  );
}

function ConnectForm({ onConnected }: { onConnected: (state: SmsAccountState) => void }) {
  const { showToast } = useModal();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [header, setHeader] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onConnected(await api<SmsAccountState>("/api/sms-account", json("PUT", { username, password, header })));
      showToast("SMS hesabı bağlandı.", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hesap bağlanamadı.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SettingsField label="Abone Numarası">
          <input aria-label="Abone numarası" required maxLength={50} inputMode="numeric" autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="850XXXXXXX" className={settingsInputClass} />
        </SettingsField>
        <SettingsField label="API Şifresi">
          <input aria-label="API şifresi" required maxLength={200} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={settingsInputClass} />
        </SettingsField>
        <SettingsField label="Gönderici Adı">
          <input aria-label="Gönderici adı" required minLength={3} maxLength={11} autoComplete="off" value={header} onChange={(e) => setHeader(e.target.value)} placeholder="KLINIKADI" className={settingsInputClass} />
        </SettingsField>
      </div>
      <p className="text-[13px] text-text-secondary">
        API şifresini Netgsm panelinde Abonelik İşlemleri &gt; API İşlemleri bölümünden alırsınız. Gönderici adının Netgsm&apos;de onaylanmış olması gerekir. Bağlarken bilgiler denetlenir, SMS gönderilmez.
      </p>
      {error && (
        <p role="alert" className="text-sm text-status-danger-text">
          {error}
        </p>
      )}
      <button type="submit" disabled={saving} className={`${primaryButton} disabled:opacity-60`}>
        {saving ? "Denetleniyor..." : "Hesabı Bağla"}
      </button>
    </form>
  );
}
