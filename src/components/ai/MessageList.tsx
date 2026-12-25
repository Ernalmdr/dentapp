"use client";

import { CalendarDays, Copy, Sparkles } from "lucide-react";
import { toAppointmentPatient } from "@/lib/patients-client";
import type { Patient } from "@/lib/types";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { useModal } from "@/components/modals/ModalContext";
import type { AnswerBlock, ChatMessage } from "@/lib/ai-demo";
import { cn } from "@/lib/utils";

const asText = (blocks: AnswerBlock[]) =>
  blocks
    .map((b) => {
      if (b.type === "text") return b.text;
      if (b.type === "slots") return b.slots.map((s) => s.label).join(", ");
      return [b.head, ...b.rows].map((r) => r.join("\t")).join("\n");
    })
    .join("\n\n");

interface Props {
  messages: ChatMessage[];
  /** Fills in the appointment form when a suggested time is picked. */
  patient?: Patient;
  /** An answer is being worked out. */
  waiting?: boolean;
}

export default function MessageList({ messages, patient, waiting }: Props) {
  return (
    <ol className="space-y-5">
      {messages.map((message, i) =>
        message.role === "user" ? (
          <li key={i} className="flex justify-end">
            <p className="max-w-[85%] whitespace-pre-wrap wrap-anywhere rounded-2xl rounded-br-sm bg-green-800 px-4 py-3 text-sm leading-relaxed text-white">
              {message.text}
            </p>
          </li>
        ) : (
          <li key={i} className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-green-800 text-white max-sm:hidden">
              <Sparkles className="h-4 w-4" />
            </span>
            <Answer blocks={message.blocks} live={message.live} patient={patient} />
          </li>
        )
      )}
      {waiting && (
        <li className="sm:pl-12">
          <SkeletonLines />
        </li>
      )}
    </ol>
  );
}

function Answer({ blocks, live, patient }: { blocks: AnswerBlock[]; live?: boolean; patient?: Patient }) {
  const { openAppointmentModal, showToast } = useModal();

  const copy = () =>
    navigator.clipboard.writeText(asText(blocks)).then(
      () => showToast("Yanıt kopyalandı."),
      () => showToast("Yanıt kopyalanamadı.", "error")
    );

  return (
    <div className="min-w-0 flex-1">
      <div className="space-y-3 rounded-2xl rounded-tl-sm border border-neutral-border bg-neutral-white p-4 text-sm leading-relaxed text-text-body">
        {blocks.map((block, i) => {
          if (block.type === "text") return <p key={i}>{block.text}</p>;
          if (block.type === "slots")
            return (
              <div key={i} className="flex flex-wrap gap-2">
                {block.slots.map((slot) => (
                  <button
                    key={`${slot.label}-${slot.preset?.dentistId ?? ""}`}
                    type="button"
                    onClick={() => openAppointmentModal({ ...slot.preset, ...(patient && { patient: toAppointmentPatient(patient) }) })}
                    className="inline-flex items-center gap-2 rounded-xl bg-neutral-soft px-3 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-neutral-border cursor-pointer"
                  >
                    <CalendarDays className="h-3.5 w-3.5" />
                    {slot.label}
                  </button>
                ))}
              </div>
            );
          return <AnswerTable key={i} head={block.head} rows={block.rows} />;
        })}
      </div>
      <div className="mt-1.5 flex items-center gap-2 text-xs text-text-secondary">
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-neutral-soft cursor-pointer">
          <Copy className="h-3.5 w-3.5" />
          Kopyala
        </button>
        <span className="rounded-full bg-status-info-bg px-2 py-0.5 text-[10px] font-semibold text-status-info-text">{live ? "Klinik Kayıtlarından" : "Örnek Yanıt"}</span>
      </div>
    </div>
  );
}

function AnswerTable({ head, rows }: { head: string[]; rows: string[][] }) {
  const last = head.length - 1;
  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-border">
      <table className="w-full text-left text-xs">
        <thead className="bg-neutral-soft text-[11px] uppercase tracking-wider text-text-secondary">
          <tr>
            {head.map((h, i) => (
              <th key={h} className={cn("px-2 py-2 font-semibold sm:px-3", i === last && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-border">
          {rows.map((r) => (
            <tr key={r.join()}>
              {r.map((cell, i) => (
                <td key={i} className={cn("px-2 py-2.5 tabular-nums sm:px-3", i === last && "whitespace-nowrap text-right")}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
