import { CircleAlert, CircleDot, Loader2 } from "lucide-react";
import { ghostButtonSmall, primaryButtonSmall } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";

interface SaveBarProps {
  /** e.g. "Kaydedilmemiş 2 değişiklik var". */
  message: string;
  saving: boolean;
  /** Why the last attempt failed. */
  error?: string | null;
  onSave: () => void;
  onDiscard: () => void;
}

/** Stays at the foot of the window; rendered while there is something to save. */
export default function SaveBar({ message, saving, error, onSave, onDiscard }: SaveBarProps) {
  const Icon = saving ? Loader2 : error ? CircleAlert : CircleDot;
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "sticky bottom-4 z-20 flex items-center gap-2 sm:gap-3 rounded-2xl border bg-neutral-surface py-3 pl-4 pr-3 sm:pl-5 shadow-xl animate-in fade-in duration-200",
        error ? "border-status-danger-border text-status-danger-text" : "border-neutral-border text-text-primary",
      )}
    >
      <Icon className={cn("h-4.5 w-4.5 shrink-0", saving && "animate-spin")} />
      <p className="min-w-0 flex-1 text-sm font-semibold">{saving ? "Kaydediliyor..." : (error ?? message)}</p>
      <button type="button" onClick={onDiscard} disabled={saving} className={cn(ghostButtonSmall, "shrink-0 disabled:cursor-not-allowed disabled:opacity-50")}>
        Vazgeç
      </button>
      <button type="button" onClick={onSave} disabled={saving} className={cn(primaryButtonSmall, "h-9 shrink-0")}>
        {error ? (
          "Tekrar Dene"
        ) : (
          <>
            <span className="sm:hidden">Kaydet</span>
            <span className="max-sm:hidden">Değişiklikleri Kaydet</span>
          </>
        )}
      </button>
    </div>
  );
}
