import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  size?: "sm" | "md";
}

const statusConfig: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  "Tamamlandı": {
    bg: "bg-status-neutral-bg",
    text: "text-status-neutral-text",
    dot: "bg-status-neutral-dot",
    border: "border-status-neutral-dot/40",
  },
  "Devam Ediyor": {
    bg: "bg-status-info-bg",
    text: "text-status-info-text",
    dot: "bg-status-info-dot",
    border: "border-status-info-dot/40",
  },
  "Planlandı": {
    bg: "bg-status-warning-bg",
    text: "text-status-warning-text",
    dot: "bg-status-warning-dot",
    border: "border-status-warning-dot/40",
  },
  "Onaylandı": {
    bg: "bg-status-success-bg",
    text: "text-status-success-text",
    dot: "bg-green-400",
    border: "border-green-400/40",
  },
  "Bekliyor": {
    bg: "bg-status-warning-bg",
    text: "text-status-warning-text",
    dot: "bg-status-warning-dot",
    border: "border-status-warning-dot/40",
  },
  "İmza Bekliyor": {
    bg: "bg-status-warning-bg",
    text: "text-status-warning-text",
    dot: "bg-status-warning-dot",
    border: "border-status-warning-dot/40",
  },
  "İmzalı": {
    bg: "bg-status-success-bg",
    text: "text-status-success-text",
    dot: "bg-green-400",
    border: "border-green-400/40",
  },
  "Hekim Onayı Bekliyor": {
    bg: "bg-status-warning-bg",
    text: "text-status-warning-text",
    dot: "bg-status-warning-dot",
    border: "border-status-warning-dot/40",
  },
  "Güven: Orta": {
    bg: "bg-status-warning-bg",
    text: "text-status-warning-text",
    dot: "bg-status-warning-dot",
    border: "border-status-warning-dot/40",
  },
  "Güven: Yüksek": {
    bg: "bg-status-success-bg",
    text: "text-status-success-text",
    dot: "bg-green-400",
    border: "border-green-400/40",
  },
  "Aktif Tedavi": {
    bg: "bg-status-success-bg",
    text: "text-status-success-text",
    dot: "bg-green-400",
    border: "border-green-400/40",
  },
  "Aktif": {
    bg: "bg-status-success-bg",
    text: "text-status-success-text",
    dot: "bg-green-400",
    border: "border-green-400/40",
  },
  "Takip": {
    bg: "bg-status-warning-bg",
    text: "text-status-warning-text",
    dot: "bg-status-warning-dot",
    border: "border-status-warning-dot/40",
  },
  "İptal": {
    bg: "bg-status-danger-bg",
    text: "text-status-danger-text",
    dot: "bg-status-danger-text",
    border: "border-status-danger-text/40",
  },
  "Sil": {
    bg: "bg-status-danger-bg",
    text: "text-status-danger-text",
    dot: "bg-status-danger-text",
    border: "border-status-danger-text/40",
  },
  "Tedavisi Yarım Kaldı": {
    bg: "bg-status-danger-bg",
    text: "text-status-danger-text",
    dot: "bg-status-danger-text",
    border: "border-status-danger-text/40",
  },
  "Onayladığı Tedavi Bekliyor": {
    bg: "bg-status-success-bg",
    text: "text-status-success-text",
    dot: "bg-green-400",
    border: "border-green-400/40",
  },
  "Kontrol Zamanı Geçti": {
    bg: "bg-status-info-bg",
    text: "text-status-info-text",
    dot: "bg-status-info-dot",
    border: "border-status-info-dot/40",
  },
  "Planlanan Tedavi Bekliyor": {
    bg: "bg-status-warning-bg",
    text: "text-status-warning-text",
    dot: "bg-status-warning-dot",
    border: "border-status-warning-dot/40",
  },
  "Aktarılacak": {
    bg: "bg-status-success-bg",
    text: "text-status-success-text",
    dot: "bg-green-400",
    border: "border-green-400/40",
  },
  "Kontrol Ediniz": {
    bg: "bg-status-warning-bg",
    text: "text-status-warning-text",
    dot: "bg-status-warning-dot",
    border: "border-status-warning-dot/40",
  },
  "Ad Soyad Yok": {
    bg: "bg-status-danger-bg",
    text: "text-status-danger-text",
    dot: "bg-status-danger-text",
    border: "border-status-danger-text/40",
  },
  "Laboratuvarda": {
    bg: "bg-status-info-bg",
    text: "text-status-info-text",
    dot: "bg-status-info-dot",
    border: "border-status-info-dot/40",
  },
  "Gecikti": {
    bg: "bg-status-danger-bg",
    text: "text-status-danger-text",
    dot: "bg-status-danger-text",
    border: "border-status-danger-text/40",
  },
  "Klinikte": {
    bg: "bg-status-success-bg",
    text: "text-status-success-text",
    dot: "bg-green-400",
    border: "border-green-400/40",
  },
  "Arşiv": {
    bg: "bg-status-neutral-bg",
    text: "text-status-neutral-text",
    dot: "bg-status-neutral-dot",
    border: "border-status-neutral-dot/40",
  },
};

export default function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig["Arşiv"];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-semibold border shadow-2xs",
        config.bg,
        config.text,
        config.border,
        size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", config.dot)} />
      {status}
    </span>
  );
}
