"use client";

import { useState } from "react";
import { Monitor } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { SettingsSection } from "@/components/settings/SettingsUI";
import EmptyState from "@/components/ui/EmptyState";
import LoadState from "@/components/ui/LoadState";
import { dangerOutlineButton, primaryButton } from "@/components/ui/button-styles";
import { api, json } from "@/lib/api-client";
import { toDayAndTime } from "@/lib/calendar-week";
import { timeAgo } from "@/lib/notifications";
import { usePolling } from "@/lib/use-polling";
import { useResource } from "@/lib/use-resource";
import type { PairingCode, XrayAgent } from "@/lib/xray-agents";

/** How often the list is read again while a code waits to be used. */
const PAIRING_POLL_MS = 5_000;

/** Ayarlar > Röntgen Bağlantısı: computers that send films with the connection agent (agent/). */
export default function RontgenTab() {
  const { showToast, confirm } = useModal();
  const { data, status, reload, run } = useResource<[XrayAgent[]]>(["/api/xray-agents"]);
  const agents = data?.[0] ?? [];
  const [pairing, setPairing] = useState<{ code: PairingCode; knownIds: string[] } | null>(null);
  const [creating, setCreating] = useState(false);

  // The code goes away once the new computer is in the list.
  const connected = pairing !== null && agents.some((a) => !pairing.knownIds.includes(a.id));
  const code = connected ? null : pairing?.code;
  usePolling(reload, code ? PAIRING_POLL_MS : null);

  const handleConnect = async () => {
    setCreating(true);
    try {
      const created = await api<PairingCode>("/api/xray-agents", json("POST"));
      setPairing({ code: created, knownIds: agents.map((a) => a.id) });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Kod alınamadı.", "error");
    } finally {
      setCreating(false);
    }
  };

  const handleDisconnect = async (agent: XrayAgent) => {
    const ok = await confirm({
      title: "Bağlantı Kesilsin mi?",
      record: { name: agent.name, detail: "Röntgen bilgisayarı" },
      description: "Bu bilgisayardan yeni film gelmez. Yeniden bağlamak için yeni kod gerekir.",
      confirmLabel: "Bağlantıyı Kes",
    });
    if (!ok) return;
    try {
      await run(api<void>(`/api/xray-agents/${agent.id}`, json("DELETE")));
      showToast(`${agent.name} bağlantısı kesildi.`, "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Bağlantı kesilemedi.", "error");
    }
  };

  return (
    <div className="space-y-10">
      <SettingsSection
        title="Bağlı Bilgisayarlar"
        description="Bağlantı ajanı, röntgen programının klasöre aktardığı filmleri buraya gönderir. Filmler, hastası onaylanana kadar Görüntüler sayfasında bekler."
        action={
          status.ready && (
            <button type="button" onClick={handleConnect} disabled={creating} className={`${primaryButton} disabled:opacity-60`}>
              <Monitor className="h-4 w-4" />
              Bilgisayar Bağla
            </button>
          )
        }
      >
        {code && (
          <div className="mb-6 rounded-3xl bg-green-800 px-6 py-6 text-white sm:px-8">
            <p className="text-sm">Bağlantı kodu, {toDayAndTime(new Date(code.expiresAt)).time} saatine kadar geçerli:</p>
            <p className="mt-1 font-serif text-4xl tabular-nums tracking-wide">{code.code}</p>
            <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm">
              <li>
                Röntgen programının bulunduğu bilgisayarda <strong>dentasphere-ajan.exe</strong> dosyasını açınız. Dosyayı DentaSphere ekibinden isteyiniz.
              </li>
              <li>
                Sunucu adresi olarak <strong className="break-all">{window.location.origin}</strong> yazınız.
              </li>
              <li>Filmlerin aktarıldığı klasörü, ardından bu kodu giriniz.</li>
            </ol>
          </div>
        )}

        <LoadState {...status} title="Bilgisayarlar Yüklenemedi">
          {agents.length > 0 ? (
            <ul className="divide-y divide-neutral-border border-y border-neutral-border">
              {agents.map((agent) => (
                <li key={agent.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text-primary">{agent.name}</p>
                    <p className="text-xs text-text-secondary">Son bağlantı: {agent.lastSeenAt ? timeAgo(agent.lastSeenAt) : "yok"}</p>
                  </div>
                  <button type="button" onClick={() => handleDisconnect(agent)} className={dangerOutlineButton}>
                    Bağlantıyı Kes
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            !code && <EmptyState icon={Monitor} size="card" message="Henüz Bağlı Bilgisayar Yok" subMessage="Röntgen programının kurulu olduğu bilgisayarı bağlayınız." />
          )}
        </LoadState>
      </SettingsSection>
    </div>
  );
}
