import { CircleAlert, CircleDot, Loader2 } from "lucide-react";
import { ghostButtonSmall, primaryButtonSmall } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";

interface SaveBarProps {
  /** Number of unsaved values; the bar is hidden at 0. */
  changes: number;
  saving: boolean;
  /** Why the last attempt failed. */
  error?: string | null;
  onSave: () => void;
  onDiscard: () => void;
}

/** Stays at the foot of the window while there is something to save. */
export default function SaveBar({ changes, saving, error, onSave, onDiscard }: SaveBarProps) {
  if (changes === 0) return null;
  const Icon = saving ? Loader2 : error ? CircleAlert : CircleDot;
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "sticky bottom-4 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border bg-neutral-surface py-3 pl-5 pr-3 shadow-xl animate-in fade-in duration-200",
        error ? "border-status-danger-border text-status-danger-text" : "border-neutral-border text-text-primary",
      )}
    >
      <Icon className={cn("h-4.5 w-4.5 shrink-0", saving && "animate-spin")} />
      <p className="min-w-40 flex-1 text-sm font-semibold">{saving ? "Kaydediliyor..." : (error ?? `Kaydedilmemiş ${changes} değişiklik var`)}</p>
      <button type="button" onClick={onDiscard} disabled={saving} className={cn(ghostButtonSmall, "disabled:cursor-not-allowed disabled:opacity-50")}>
        Vazgeç
      </button>
      <button type="button" onClick={onSave} disabled={saving} className={primaryButtonSmall}>
        {error ? "Yeniden Dene" : "Değişiklikleri Kaydet"}
      </button>
    </div>
  );
}
