"use client";

import React, { useState } from "react";
import { useDepsChanged } from "@/lib/use-deps-changed";
import { MessageSquare, X, Send, Sparkles, CheckCircle2 } from "lucide-react";
import { useModal } from "./ModalContext";

export function SmsModal() {
  const { smsData, closeSmsModal, showToast } = useModal();
  const [template, setTemplate] = useState("appointment");
  const [messageText, setMessageText] = useState("");
  const [phone, setPhone] = useState("");

  const templates: Record<string, string> = {
    appointment: `Sayın ${smsData.patientName}, 22 Kasım saat 10:30'da DentaSphere kliniğimizde randevunuz bulunmaktadır. Değişiklik için lütfen bize ulaşın. Sağlıklı günler dileriz.`,
    reminder: `Sayın ${smsData.patientName}, 6 aylık periyodik diş hekimi kontrol zamanınız gelmiştir. Randevu oluşturmak için bizi arayabilirsiniz.`,
    pastCare: `Sayın ${smsData.patientName}, bugün yapılan tedaviniz sonrası ilk 2 saat sıcak gıda tüketmeyiniz. Ağrı veya kanama durumunda lütfen kliniğimize ulaşın. Geçmiş olsun.`,
    balance: `Sayın ${smsData.patientName}, kliniğimizdeki tamamlanan tedavilerinize ait bakiye özetiniz hazırlanmıştır. Detaylı bilgi için kliniğimiz ile iletişime geçebilirsiniz.`,
    custom: "",
  };

  // Reset the form whenever the modal opens or its input changes
  if (useDepsChanged([smsData.isOpen, smsData.patientName, smsData.phone])) {
    if (smsData.isOpen) {
      setPhone(smsData.phone || "+90 505 321 45 67");
      setMessageText(templates.appointment);
      setTemplate("appointment");
    }
  }

  if (!smsData.isOpen) return null;

  const handleTemplateChange = (key: string) => {
    setTemplate(key);
    setMessageText(templates[key] || "");
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    showToast(`✓ SMS başarıyla iletildi (${phone}): "${messageText.slice(0, 40)}..."`, "success");
    closeSmsModal();
  };

  const charCount = messageText.length;
  const smsUnits = Math.ceil(charCount / 160) || 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={closeSmsModal}
    >
      <div
        className="w-[94%] max-h-[90vh] overflow-y-auto sm:max-w-lg md:max-w-xl mx-auto rounded-2xl bg-neutral-white p-4 sm:p-6 shadow-2xl border border-neutral-border text-text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-border">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-status-success-dot/10 text-status-success-text">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Hastaya SMS Gönder</h2>
              <p className="text-xs text-status-neutral-dot dark:text-text-secondary">{smsData.patientName}</p>
            </div>
          </div>
          <button
            onClick={closeSmsModal}
            className="p-1.5 rounded-lg text-text-icon-muted hover:text-text-body dark:hover:text-text-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSend} className="mt-4 space-y-4 text-xs">
          {/* Phone */}
          <div>
            <label className="block font-semibold mb-1 text-text-body">Alıcı Telefon Numarası</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 rounded-xl border border-neutral-border bg-neutral-surface text-text-primary dark:placeholder-text-placeholder px-3 font-mono font-bold outline-none"
              required
            />
          </div>

          {/* Quick Templates */}
          <div>
            <label className="block font-semibold mb-1.5 text-text-body">Hazır SMS Şablonları</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { key: "appointment", label: "Randevu Onayı" },
                { key: "reminder", label: "Periyodik Kontrol" },
                { key: "pastCare", label: "Tedavi Sonrası" },
                { key: "balance", label: "Bakiye Bilgisi" },
              ].map((t) => (
                <button
                  type="button"
                  key={t.key}
                  onClick={() => handleTemplateChange(t.key)}
                  className={`py-1.5 px-2 rounded-lg font-medium border text-center transition-all ${
                    template === t.key
                      ? "bg-green-600 text-white border-green-600"
                      : "border-neutral-border bg-neutral-white text-text-body hover:bg-neutral-surface"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Message Textarea */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="font-semibold text-text-body">SMS Metni</label>
              <span className="text-[11px] font-mono text-text-icon-muted dark:text-text-secondary">
                {charCount} karakter ({smsUnits} SMS)
              </span>
            </div>
            <textarea
              rows={4}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full rounded-xl border border-neutral-border bg-neutral-surface text-text-primary dark:placeholder-text-placeholder p-3 outline-none resize-none leading-relaxed"
              required
            />
          </div>

          {/* SMS Header notice */}
          <div className="p-2.5 rounded-xl bg-neutral-white flex items-center justify-between text-[11px] text-status-neutral-dot dark:text-text-secondary">
            <span>Gönderen Başlığı: <strong className="text-text-primary">DENTASPHERE</strong></span>
            <span>NetGSM API Entegre</span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-border">
            <button
              type="button"
              onClick={closeSmsModal}
              className="px-4 py-2 rounded-xl border border-neutral-border text-status-neutral-text hover:bg-neutral-surface"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-sidebar-img-wave text-white font-bold transition-colors shadow-sm"
            >
              <Send className="h-4 w-4" />
              SMS&apos;i Şimdi Gönder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
