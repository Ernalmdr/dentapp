"use client";

import React, { useEffect, useRef } from "react";
import { Clock } from "lucide-react";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import { formatCountdown } from "@/lib/idle-logout";

/** Countdown shown in the last minute before the inactivity sign-out. */
export function IdleWarningModal({ secondsLeft, onStay, onSignOut }: { secondsLeft: number; onStay: () => void; onSignOut: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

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
        onStay();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-neutral-border bg-neutral-surface p-6 text-center text-text-primary shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-xs"
    >
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-warning-bg text-status-warning-text">
        <Clock className="h-5 w-5" />
      </span>
      <h2 id="idle-title" className="mt-4 font-serif text-lg font-bold">
        Oturumunuz Kapanmak Üzere
      </h2>
      <p id="idle-text" className="mt-2 text-sm text-text-secondary">
        Bir süredir işlem yapmadınız. Hasta verilerini korumak için oturumunuz otomatik olarak kapatılacak.
      </p>
      <p role="timer" className="my-5 font-serif text-3xl tabular-nums">
        {formatCountdown(secondsLeft)}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button type="button" autoFocus onClick={onStay} className={`${primaryButton} flex-1`}>
          Oturuma Devam Et
        </button>
        <button type="button" onClick={onSignOut} className={`${softButton} flex-1`}>
          Çıkış Yap
        </button>
      </div>
    </dialog>
  );
}
