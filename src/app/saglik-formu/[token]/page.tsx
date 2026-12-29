"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CircleCheck, Link2Off, WifiOff } from "lucide-react";
import HealthForm, { Centered, FormShell } from "@/components/health-form/HealthForm";
import UnlockScreen from "@/components/health-form/UnlockScreen";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { primaryButton } from "@/components/ui/button-styles";
import { ApiError, api, json } from "@/lib/api-client";
import type { HealthFormAccess, HealthFormAnswers, HealthFormSubmission } from "@/lib/health-form";

/** The health form, on from the QR code in the clinic or from an SMS. Works without signing in. */
export default function HealthFormPage() {
  return (
    <Suspense fallback={null}>
      <HealthFormLoader />
    </Suspense>
  );
}

function HealthFormLoader() {
  const { token } = useParams<{ token: string }>();
  const url = `/api/health-forms/${token}`;
  const [access, setAccess] = useState<HealthFormAccess | null>(null);
  /** Sent again with the answers; only for a link that came by SMS. */
  const [code, setCode] = useState<string>();
  const [status, setStatus] = useState<"open" | "invalid" | "offline" | "closed">("open");

  const load = useCallback(() => {
    api<HealthFormAccess>(url)
      .then((data) => {
        setAccess(data);
        setStatus("open");
      })
      .catch((e) => setStatus(e instanceof ApiError && e.status === 404 ? "invalid" : "offline"));
  }, [url]);

  useEffect(load, [load]);

  /** The link may close while the page is open, e.g. after too many wrong codes. */
  const orInvalid = async (step: () => Promise<void>) => {
    try {
      await step();
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) throw e;
      setStatus("invalid");
    }
  };
  const sendCode = () => orInvalid(() => api<void>(`${url}/code`, { method: "POST" }));
  const unlock = (entered: string) =>
    orInvalid(async () => {
      const next = await api<HealthFormAccess>(`${url}/unlock`, json("POST", { code: entered }));
      setCode(entered);
      setAccess(next);
    });
  const submit = (answers: HealthFormAnswers) => api<void>(url, json("POST", { answers, code } satisfies HealthFormSubmission));
  const close = useCallback(() => {
    setAccess(null);
    setStatus("closed");
  }, []);

  if (status === "closed") {
    return (
      <FormShell>
        <Centered icon={<CircleCheck className="h-14 w-14" />} title="Form Tamamlandı">
          <p className="text-lg text-text-body">Bu sekmeyi kapatabilirsiniz.</p>
        </Centered>
      </FormShell>
    );
  }
  if (status === "invalid") {
    return (
      <FormShell>
        <Centered icon={<Link2Off className="h-14 w-14" />} title="Bağlantı Geçerli Değil">
          <p className="text-lg text-text-body">Formun süresi dolmuş ya da form daha önce gönderilmiş. Yeni bağlantı için kliniğe haber verin.</p>
        </Centered>
      </FormShell>
    );
  }
  if (status === "offline") {
    return (
      <FormShell>
        <Centered icon={<WifiOff className="h-14 w-14" />} title="Form Açılamadı">
          <p className="mb-6 text-lg text-text-body">İnternet bağlantısını kontrol edip tekrar deneyin.</p>
          <button type="button" onClick={load} className={primaryButton}>
            Tekrar Dene
          </button>
        </Centered>
      </FormShell>
    );
  }
  if (!access) {
    return (
      <FormShell>
        <SkeletonLines rows={6} />
      </FormShell>
    );
  }
  if (access.status === "locked") return <UnlockScreen form={access.form} onSendCode={sendCode} onUnlock={unlock} />;
  return <HealthForm info={access.form} onSubmit={submit} onClose={close} />;
}
