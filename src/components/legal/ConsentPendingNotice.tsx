import Link from "next/link";
import { PenLine } from "lucide-react";

/** Warns on an appointment that the patient has a consent form still waiting for a signature. */
export function ConsentPendingNotice({ patientId }: { patientId: string }) {
  return (
    <div role="status" className="flex items-start gap-2 rounded-xl border border-status-warning-dot/40 bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning-text">
      <PenLine className="mt-px h-4 w-4 shrink-0" />
      <p>
        <span className="font-semibold">Hastanın onam formu imzalanmamış.</span> Tedaviye başlamadan önce imzalatınız.{" "}
        <Link href={`/hastalar/${patientId}/belgeler`} className="font-semibold underline">
          Belgelere Git
        </Link>
      </p>
    </div>
  );
}
