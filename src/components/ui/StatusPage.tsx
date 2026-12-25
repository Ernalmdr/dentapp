import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatusPageProps {
  icon: LucideIcon;
  /** Shown very large in place of the icon, e.g. "404". */
  code?: string;
  title: string;
  description: ReactNode;
  /** What to tell support, e.g. the digest of an unexpected error. */
  errorCode?: string | null;
  /** "danger" for errors, "neutral" for everything else (404, no access). */
  tone?: "neutral" | "danger";
  /** Buttons or links; the first one should be the primary action. */
  children?: ReactNode;
}

/** Whole-page states: not found, unexpected error, no access. */
export default function StatusPage({ icon: Icon, code, title, description, errorCode, tone = "neutral", children }: StatusPageProps) {
  return (
    <div className="max-w-xl py-6 sm:py-10">
      {code ? (
        <p aria-hidden="true" className="font-serif text-[110px] leading-[0.9] text-text-primary sm:text-[168px]">
          {code}
        </p>
      ) : (
        <Icon strokeWidth={1.5} className={cn("size-16 sm:size-20", tone === "danger" ? "text-status-danger-text" : "text-text-primary")} />
      )}
      <h1 className="mt-6 font-serif text-[30px] leading-tight text-text-primary sm:text-[40px]">{title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-text-body">{description}</p>
      {errorCode && (
        <p className="mt-5 text-sm text-text-secondary">
          Hata kodu <b className="ml-1.5 text-base font-semibold text-text-primary tabular-nums select-all">{errorCode}</b>
        </p>
      )}
      {children && <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">{children}</div>}
    </div>
  );
}
