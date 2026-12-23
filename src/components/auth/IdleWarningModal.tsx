"use client";

import React, { useEffect, useRef, useState } from "react";
import { LoaderCircle, LogOut } from "lucide-react";
import { AuthNotice, authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthUI";
import { IDLE_WARNING_MS, formatCountdown } from "@/lib/idle-logout";

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Countdown shown in the last minute before the inactivity sign-out. On phones it sits at the bottom edge. */
export function IdleWarningModal({ secondsLeft, onStay, onSignOut }: { secondsLeft: number; onStay: () => void; onSignOut: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [leaving, setLeaving] = useState(false);

  // A native modal dialog keeps the focus inside and sits above any modal already open.
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      role="alertdialog"
      aria-labelledby="idle-title"
      aria-describedby="idle-text"
      onCancel={(e) => {
        e.preventDefault();
        if (!leaving) onStay();
      }}
      className="mx-auto mb-0 mt-auto w-full max-w-lg rounded-t-2xl border border-neutral-border bg-neutral-surface p-5 text-text-primary shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-xs sm:my-auto sm:rounded-2xl sm:p-7"
    >
      <div className="flex items-start gap-4 sm:gap-6">
        <div className="relative h-24 w-24 shrink-0">
          <svg viewBox="0 0 96 96" className="-rotate-90" fill="none" strokeWidth="7" aria-hidden="true">
            <circle cx="48" cy="48" r={RADIUS} className="stroke-neutral-border" />
            <circle
              cx="48"
              cy="48"
              r={RADIUS}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - (secondsLeft * 1000) / IDLE_WARNING_MS)}
              className="stroke-status-warning-dot transition-[stroke-dashoffset] duration-1000 ease-linear"
            />
          </svg>
          <p role="timer" className="absolute inset-0 flex flex-col items-center justify-center text-xl font-bold leading-tight tabular-nums">
            {formatCountdown(secondsLeft)}
            <span className="text-[11px] font-normal text-text-secondary">saniye</span>
          </p>
        </div>
        <div>
          <h2 id="idle-title" className="font-serif text-2xl leading-tight sm:text-3xl">
            Oturumunuz Kapanmak Üzere
          </h2>
          <p id="idle-text" className="mt-2 text-sm leading-6 text-text-body">
            Bir süredir işlem yapılmadı. Hasta verilerinin korunması için süre dolunca otomatik olarak çıkış yapılacak.
          </p>
        </div>
      </div>
      <AuthNotice tone="info" title="Kaydetmediğiniz bilgiler olabilir." className="my-5">
        Oturumda kalırsanız yazdıklarınız korunur.
      </AuthNotice>
      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <button type="button" autoFocus onClick={onStay} disabled={leaving} className={authPrimaryButton}>
          Oturumda Kal
        </button>
        <button
          type="button"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            onSignOut();
          }}
          className={authSecondaryButton}
        >
          {leaving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
          {leaving ? "Çıkış Yapılıyor..." : "Çıkış Yap"}
        </button>
      </div>
    </dialog>
  );
}
