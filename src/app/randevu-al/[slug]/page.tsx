"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { Link2Off, WifiOff } from "lucide-react";
import BookingForm, { BOOKING_TITLE } from "@/components/booking/BookingForm";
import { Centered, FormShell } from "@/components/health-form/HealthForm";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { primaryButton } from "@/components/ui/button-styles";
import { ApiError } from "@/lib/api-client";
import type { BookingInfo } from "@/lib/booking";
import { useResource } from "@/lib/use-resource";

/** The clinic's public page where a patient asks for an appointment. Works without signing in. */
export default function BookingPage() {
  return (
    <Suspense fallback={null}>
      <BookingLoader />
    </Suspense>
  );
}

function BookingLoader() {
  const { slug } = useParams<{ slug: string }>();
  const url = `/api/booking/${slug}`;
  const { data, status } = useResource<[BookingInfo]>([url]);

  if (data) return <BookingForm info={data[0]} url={url} />;
  if (status.error instanceof ApiError && status.error.status === 404) {
    return (
      <FormShell title={BOOKING_TITLE}>
        <Centered icon={<Link2Off className="h-14 w-14" />} title="Online Randevu Kapalı">
          <p className="text-lg text-text-body">Bu bağlantıdan şu anda randevu alınmıyor. Randevu için kliniği arayın.</p>
        </Centered>
      </FormShell>
    );
  }
  if (status.error) {
    return (
      <FormShell title={BOOKING_TITLE}>
        <Centered icon={<WifiOff className="h-14 w-14" />} title="Sayfa Açılamadı">
          <p className="mb-6 text-lg text-text-body">İnternet bağlantısını kontrol edip tekrar deneyin.</p>
          <button type="button" onClick={status.onRetry} className={primaryButton}>
            Tekrar Dene
          </button>
        </Centered>
      </FormShell>
    );
  }
  return (
    <FormShell title={BOOKING_TITLE}>
      <SkeletonLines rows={6} />
    </FormShell>
  );
}
