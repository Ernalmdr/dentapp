"use client";

import { useState } from "react";
import Link from "next/link";
import { ImageIcon, Send } from "lucide-react";
import PatientSelect from "@/components/ui/PatientSelect";
import { XRAY_PATH } from "@/lib/ai-demo";

interface Props {
  placeholder: string;
  patientId: string;
  onPatientChange: (patientId: string) => void;
  onSend: (text: string) => void;
  disabled: boolean;
}

export default function Composer({ placeholder, patientId, onPatientChange, onSend, disabled }: Props) {
  const [text, setText] = useState("");

  const send = () => {
    if (disabled || !text.trim()) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="rounded-2xl border border-neutral-border bg-neutral-white p-3 shadow-2xs focus-within:border-green-500"
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends; Shift+Enter adds a line. Enter that confirms an IME suggestion does neither.
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            send();
          }}
          rows={2}
          maxLength={2000}
          placeholder={placeholder}
          aria-label="Mesajınız"
          className="block w-full resize-none bg-transparent px-1 text-sm text-text-primary placeholder:text-text-placeholder focus:outline-none"
        />
        <div className="mt-2 flex items-center gap-2">
          <Link
            href={XRAY_PATH}
            title="Röntgen Analizi"
            aria-label="Röntgen Analizi"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-neutral-soft text-text-body transition-colors hover:bg-neutral-border"
          >
            <ImageIcon className="h-4 w-4" />
          </Link>
          <PatientSelect
            value={patientId}
            onChange={onPatientChange}
            className="h-10 min-w-0 max-w-60 flex-1 rounded-xl bg-neutral-soft px-3 text-sm text-text-body cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
          />
          <button
            type="submit"
            disabled={disabled || !text.trim()}
            aria-label="Gönder"
            className="ml-auto flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-800 text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-green-400 dark:hover:bg-green-500 cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
      <p className="mt-3 text-center text-xs text-text-secondary">
        Yanıtlar yardımcı bilgidir; teşhis ve tedavi kararı her zaman hekime aittir.
      </p>
    </div>
  );
}
