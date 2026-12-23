"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { type LucideIcon, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MenuAction {
  label: string;
  icon: LucideIcon;
  /** A page to go to, or `onSelect` for anything else. */
  href?: string;
  onSelect?: () => void;
  danger?: boolean;
}

const WIDTH = 208;

/**
 * The "⋯" button with its menu. The menu is placed on the screen, not inside its row,
 * so scrolling tables do not cut it off.
 */
export default function ActionMenu({ actions, label = "Diğer İşlemler", className }: { actions: MenuAction[]; label?: string; className?: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<React.CSSProperties | null>(null);
  const close = () => setPosition(null);

  const open = () => {
    const rect = button.current!.getBoundingClientRect();
    const height = actions.length * 36 + 24;
    const below = rect.bottom + height + 8 < window.innerHeight;
    setPosition({
      width: WIDTH,
      left: Math.max(8, rect.right - WIDTH),
      ...(below ? { top: rect.bottom + 4 } : { bottom: window.innerHeight - rect.top + 4 }),
    });
  };

  const item = (danger?: boolean) =>
    cn(
      "flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer",
      danger ? "text-status-danger-text hover:bg-status-danger-bg" : "text-text-body hover:bg-neutral-track hover:text-text-primary"
    );

  return (
    <>
      <button
        ref={button}
        type="button"
        title={label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={position !== null}
        onClick={open}
        className={cn("rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-neutral-track hover:text-text-primary cursor-pointer", className)}
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>
      {position && (
        <div className="fixed inset-0 z-50" onClick={close} onWheel={close} onKeyDown={(e) => e.key === "Escape" && close()}>
          <div
            role="menu"
            style={position}
            className="fixed rounded-xl border border-neutral-border bg-neutral-surface py-1.5 shadow-lg animate-in fade-in duration-150"
          >
            {actions.map(({ label: text, icon: Icon, href, onSelect, danger }, i) => {
              const content = (
                <>
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {text}
                </>
              );
              return href ? (
                <Link key={text} role="menuitem" href={href} autoFocus={i === 0} className={item(danger)}>
                  {content}
                </Link>
              ) : (
                <button key={text} type="button" role="menuitem" autoFocus={i === 0} onClick={onSelect} className={item(danger)}>
                  {content}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
