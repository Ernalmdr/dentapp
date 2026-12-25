import BannerHeader from "@/components/layout/BannerHeader";
import { AccessLog } from "@/components/settings/AccessLog";

export default function AccessLogPage() {
  return (
    <div className="flex flex-col gap-6 pb-10">
      <BannerHeader
        title="Erişim Kayıtları"
        description="Hasta kayıtlarına kimin ne zaman eriştiğini ve klinik verisindeki tüm değişiklikleri gösterir."
        breadcrumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: "Ayarlar", href: "/ayarlar" },
          { label: "Güvenlik", href: "/ayarlar?tab=guvenlik" },
          { label: "Erişim Kayıtları" },
        ]}
      />
      <AccessLog />
    </div>
  );
}
