"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useDepsChanged } from "@/lib/use-deps-changed";
import { Search, User, Calendar, FileText, Stethoscope, Image, DollarSign, ArrowRight, CornerDownLeft } from "lucide-react";
import { useModal } from "./ModalContext";
import { usePatients } from "@/lib/patients-client";

export function CommandPalette() {
  const { isCommandPaletteOpen, closeCommandPalette, openAppointmentModal } = useModal();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { patients } = usePatients(isCommandPaletteOpen);

  // Clear the search each time the palette opens
  if (useDepsChanged([isCommandPaletteOpen]) && isCommandPaletteOpen) {
    setQuery("");
  }

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isCommandPaletteOpen]);

  if (!isCommandPaletteOpen) return null;

  const quickLinks = [
    { name: "Genel Bakış", href: "/", icon: Calendar, category: "Sayfalar" },
    { name: "Hasta Listesi", href: "/hastalar", icon: User, category: "Sayfalar" },
    { name: "Randevu Takvimi", href: "/randevular", icon: Calendar, category: "Sayfalar" },
    { name: "Klinik Finans & Kasa", href: "/finans", icon: DollarSign, category: "Sayfalar" },
    { name: "Röntgen & Görüntü Arşivi", href: "/goruntuler", icon: Image, category: "Sayfalar" },
    { name: "Klinik Ayarları", href: "/ayarlar", icon: Stethoscope, category: "Sayfalar" },
  ];

  const filteredPatients = query.trim()
    ? patients.filter(
        (p) =>
          `${p.firstName} ${p.lastName}`.toLowerCase().includes(query.toLowerCase()) ||
          p.phone.includes(query) ||
          p.hsNo.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  const filteredLinks = query.trim()
    ? quickLinks.filter((l) => l.name.toLowerCase().includes(query.toLowerCase()))
    : quickLinks;

  const navigateTo = (href: string) => {
    closeCommandPalette();
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-24 p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={closeCommandPalette}
    >
      <div
        className="w-[94%] max-h-[90vh] overflow-y-auto sm:max-w-lg md:max-w-xl mx-auto rounded-2xl bg-neutral-white shadow-2xl border border-neutral-border text-text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-border">
          <Search className="h-5 w-5 text-text-icon-muted" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Hasta adı, TC, telefon veya gitmek istediğiniz sayfa..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm outline-none placeholder-text-icon-muted dark:placeholder-text-placeholder dark:text-text-primary"
          />
          <kbd className="hidden sm:inline-block rounded border border-neutral-border bg-neutral-white px-2 py-0.5 text-[11px] font-medium text-status-neutral-dot dark:text-text-secondary">
            ESC
          </kbd>
        </div>

        {/* Content list */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {/* Patients Section */}
          {filteredPatients.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-text-icon-muted">
                Hastalar ({filteredPatients.length})
              </p>
              <div className="space-y-0.5 mt-1">
                {filteredPatients.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => navigateTo(`/hastalar/${p.id}`)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-neutral-soft cursor-pointer transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-600/10 dark:bg-neutral-soft text-green-600 dark:text-status-success-text text-xs font-bold">
                        {p.firstName[0]}{p.lastName[0]}
                      </div>
                      <div>
                        <p className="text-xs font-semibold">{p.firstName} {p.lastName}</p>
                        <p className="text-[11px] text-status-neutral-dot dark:text-text-secondary">{p.hsNo} • {p.phone}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-text-icon-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Actions / Links */}
          <div>
            <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-text-icon-muted">
              Hızlı Sayfalar
            </p>
            <div className="space-y-0.5 mt-1">
              {filteredLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.name}
                    onClick={() => navigateTo(item.href)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-neutral-soft cursor-pointer transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-white text-status-neutral-text">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-medium">{item.name}</span>
                    </div>
                    <CornerDownLeft className="h-3.5 w-3.5 text-text-icon-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-neutral-surface border-t border-neutral-border flex items-center justify-between text-[11px] text-status-neutral-dot dark:text-text-secondary">
          <span>Öneri: <strong className="text-text-body dark:text-text-primary">Ctrl + K</strong> ile istediğiniz zaman açabilirsiniz</span>
          <button
            onClick={() => {
              closeCommandPalette();
              openAppointmentModal();
            }}
            className="font-semibold text-green-600 dark:text-status-success-text hover:underline"
          >
            + Yeni Randevu Aç
          </button>
        </div>
      </div>
    </div>
  );
}
