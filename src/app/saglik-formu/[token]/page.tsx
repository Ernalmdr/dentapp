"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CircleCheck, Link2Off, WifiOff } from "lucide-react";
import HealthForm, { Centered, FormShell } from "@/components/health-form/HealthForm";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { primaryButton } from "@/components/ui/button-styles";
import { ApiError, api, json } from "@/lib/api-client";
import type { HealthFormAnswers, HealthFormInfo } from "@/lib/health-form";
import { PhoneSwitch } from "@/legacy-phone/PhoneSwitch";
import LegacyHealthFormPage from "@/legacy-phone/app/saglik-formu/token/page";

/** The health form on the waiting-room tablet (Anamnez > Hasta Tabletinde Aç). Works without signing in. */
function HealthFormPage() {
  return (
    <Suspense fallback={null}>
      <HealthFormLoader />
    </Suspense>
  );
}

function HealthFormLoader() {
  const { token } = useParams<{ token: string }>();
  const url = `/api/health-forms/${token}`;
  const [info, setInfo] = useState<HealthFormInfo | null>(null);
  const [status, setStatus] = useState<"open" | "invalid" | "offline" | "closed">("open");

  const load = useCallback(() => {
    api<HealthFormInfo>(url)
      .then((data) => {
        setInfo(data);
        setStatus("open");
      })
      .catch((e) => setStatus(e instanceof ApiError && e.status === 404 ? "invalid" : "offline"));
  }, [url]);

  useEffect(load, [load]);

  const submit = (answers: HealthFormAnswers) => api<void>(url, json("POST", answers));
  const close = useCallback(() => {
    setInfo(null);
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
          <p className="text-lg text-text-body">Formun süresi dolmuş ya da form daha önce gönderilmiş. Lütfen görevliye haber verin.</p>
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
  if (!info) {
    return (
      <FormShell>
        <SkeletonLines rows={6} />
      </FormShell>
    );
  }
  return <HealthForm info={info} onSubmit={submit} onClose={close} />;
}

export default function HealthFormPageOrLegacy() {
  return (
    <PhoneSwitch legacy={<LegacyHealthFormPage />}>
      <HealthFormPage />
    </PhoneSwitch>
  );
}
