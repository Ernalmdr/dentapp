"use client";

import React, { useEffect, useRef, useState } from "react";
import { LoaderCircle, LogOut } from "lucide-react";
import { authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthUI";
import { IDLE_WARNING_MS, formatCountdown } from "@/lib/idle-logout";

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
      className="mx-auto mb-0 mt-auto w-full max-w-lg overflow-hidden rounded-t-2xl border border-neutral-border bg-neutral-surface text-text-primary shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-xs sm:my-auto sm:rounded-2xl"
    >
      <div className="bg-green-800 px-5 pb-5 pt-6 text-white sm:px-7 sm:pb-6 sm:pt-7">
        <div className="flex items-end justify-between">
          <p role="timer" className="font-serif text-7xl leading-none tabular-nums sm:text-8xl">
            {formatCountdown(secondsLeft)}
          </p>
          <span className="text-sm text-green-200">kaldı</span>
        </div>
        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-green-600" aria-hidden="true">
          <div
            className="h-full rounded-full bg-green-200 transition-[width] duration-1000 ease-linear"
            style={{ width: `${((secondsLeft * 1000) / IDLE_WARNING_MS) * 100}%` }}
          />
        </div>
      </div>
      <div className="p-5 sm:p-7">
        <h2 id="idle-title" className="font-serif text-2xl leading-tight">
          Oturumunuz Kapanmak Üzere
        </h2>
        <p id="idle-text" className="mt-2 text-sm leading-6 text-text-body">
          Bir süredir işlem yapılmadı. Hasta verilerinin korunması için süre dolunca otomatik olarak çıkış yapılacak.
        </p>
        <p className="mb-6 mt-4 text-sm leading-6 text-text-secondary">
          <strong className="font-semibold text-text-primary">Kaydetmediğiniz bilgiler olabilir.</strong> Oturumda kalırsanız yazdıklarınız korunur.
        </p>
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
      </div>
    </dialog>
  );
}
