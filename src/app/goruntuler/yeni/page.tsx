"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import BannerHeader from "@/components/layout/BannerHeader";
import ImageForm from "@/components/images/ImageForm";
import { useModal } from "@/components/modals/ModalContext";
import { uploadImage } from "@/lib/images-client";

export default function YeniGoruntuYuklePage() {
  const router = useRouter();
  const { showToast } = useModal();
  const back = () => router.push("/goruntuler");

  return (
    <div className="flex flex-col gap-6 max-w-3xl mx-auto">
      <BannerHeader
        title="Yeni Radyoloji Görüntüsü Yükle"
        description="Röntgen cihazından veya bilgisayarınızdan JPEG, PNG ya da WebP formatında çekim aktarın."
        breadcrumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: "Görüntüler", href: "/goruntuler" },
          { label: "Yeni Görüntü Yükle" },
        ]}
        actions={
          <button
            type="button"
            onClick={back}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-track dark:bg-neutral-white hover:bg-neutral-border dark:hover:bg-neutral-soft px-3.5 py-2 text-xs font-semibold text-text-primary transition-colors shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-text-secondary" />
            Görüntü Arşivine Dön
          </button>
        }
      />

      <div className="rounded-2xl bg-neutral-surface p-6 border border-neutral-border shadow-xs">
        <ImageForm
          onCancel={back}
          onSubmit={async (file, draft) => {
            if (!file) return;
            const saved = await uploadImage(file, draft);
            showToast(`"${saved.patientName}" hastasına ait ${saved.type} görüntüsü arşive kaydedildi.`, "success");
            back();
          }}
        />
      </div>
    </div>
  );
}
