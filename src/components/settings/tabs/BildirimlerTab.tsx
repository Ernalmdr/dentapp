"use client";

import { Bell, Info, Mail, MessageSquare, type LucideIcon } from "lucide-react";
import SoonBadge from "@/components/ui/SoonBadge";
import { SettingsSection, SettingsField, SettingsToggle, SettingsToggleRow, settingsInputClass } from "@/components/settings/SettingsUI";
import { NOTIFICATION_EVENTS, preferenceRow, type NotificationKind } from "@/lib/notifications";
import type { NotificationSettings, ReminderSettings } from "@/lib/settings-types";
import { cn } from "@/lib/utils";

type Channel = keyof NotificationSettings["channels"];

const CHANNELS: { id: Channel; label: string; title: string; description: string; icon: LucideIcon; soon?: boolean }[] = [
  { id: "inApp", label: "Uygulama", title: "Uygulama İçi", description: "Zil menüsünde görünür.", icon: Bell },
  { id: "email", label: "E-posta", title: "E-posta", description: "Bildirimi alacak ekip üyelerinin hesap e-postasına gönderilir.", icon: Mail },
  { id: "sms", label: "SMS", title: "SMS", description: "Ekibe SMS bildirimi henüz yok. Hasta hatırlatmaları Randevu Ayarları bölümünde.", icon: MessageSquare, soon: true },
];

const EVENTS: { kind: NotificationKind; description: string }[] = [
  { kind: "appointment", description: "Takvime yeni randevu eklendiğinde." },
  { kind: "appointment-cancelled", description: "Bir randevu iptal edildiğinde." },
  { kind: "appointment-moved", description: "Randevunun tarihi veya saati değiştiğinde." },
  { kind: "payment", description: "Hastadan tahsilat kaydedildiğinde." },
  { kind: "overdue", description: "Taksit veya ödeme vadesi geçtiğinde." },
  { kind: "stock", description: "Bir ürün kritik seviyenin altına indiğinde." },
  { kind: "image", description: "Hasta kartına görüntü yüklendiğinde." },
  { kind: "lab", description: "Yarın randevusu olan hastanın işi laboratuvardan gelmediyse." },
  { kind: "health-form", description: "Hasta sağlık formunu doldurup gönderdiğinde." },
  { kind: "summary", description: "Her sabah 09:00'da günün randevu listesi." },
];

const REMINDERS: { id: keyof ReminderSettings; title: string; description: string }[] = [
  { id: "today", title: "Bugünkü randevular", description: "Bugünün randevu sayısı." },
  { id: "approval", title: "Onay bekleyen tedaviler", description: "Hastanın onayını bekleyen planlı tedaviler." },
  { id: "stock", title: "Kritik stok", description: "Eşiğin altına inen ürünler. Stok yetkisi olanlar görür." },
  { id: "expense", title: "Ödeme bekleyen giderler", description: "Ödenmemiş giderlerin sayısı ve toplamı. Fatura yetkisi olanlar görür." },
  { id: "receivable", title: "Bekleyen alacak", description: "Hastaların toplam borcu. Fatura yetkisi olanlar görür." },
];

/** The columns of the matrix, shared by its head and rows. */
const ROW_GRID = "sm:grid sm:grid-cols-[minmax(0,1fr)_repeat(3,96px)] sm:items-center sm:gap-x-4 xl:grid-cols-[minmax(0,1fr)_repeat(3,150px)]";

interface BildirimlerTabProps {
  value: NotificationSettings;
  /** Last saved settings, to point out the rows that changed. */
  saved: NotificationSettings;
  onChange: (val: NotificationSettings) => void;
}

export default function BildirimlerTab({ value, saved, onChange }: BildirimlerTabProps) {
  return (
    <div className="space-y-10">
      <section>
        <div className={cn("sm:items-start sm:border-b sm:border-neutral-border-strong sm:pb-5", ROW_GRID)}>
          <div>
            <h2 className="font-serif text-2xl leading-tight text-text-primary">Hangi olay, hangi kanaldan?</h2>
            <p className="mt-1 text-sm text-text-secondary">Bir kanalı kapatırsanız altındaki tüm olaylar için o kanal susturulur.</p>
          </div>
          {/* A card above the list on phones, the heads of the columns from sm up. */}
          <ul className="my-5 divide-y divide-neutral-border rounded-2xl border border-neutral-border bg-neutral-surface px-4 sm:contents">
            {CHANNELS.map(({ id, title, description, icon: Icon, soon }) => (
              <li key={id} className="flex items-center gap-3.5 py-4 sm:block sm:py-0">
                <Icon className="h-4.5 w-4.5 shrink-0 text-text-body sm:hidden" />
                <div className="min-w-0 flex-1 sm:hidden">
                  <p className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                    {title}
                    {soon && <SoonBadge />}
                  </p>
                  <p className="mt-0.5 text-[13px] text-text-secondary">{description}</p>
                </div>
                <SettingsToggle
                  checked={!soon && value.channels[id]}
                  disabled={soon}
                  onChange={(checked) => onChange({ ...value, channels: { ...value.channels, [id]: checked } })}
                  ariaLabel={title}
                />
                <div className="hidden sm:mt-2.5 sm:block">
                  <p className="flex items-center gap-1.5 text-[13px] font-semibold text-text-primary">
                    <Icon className="h-4 w-4 shrink-0 text-text-secondary" />
                    {title}
                  </p>
                  {soon ? <SoonBadge className="mt-1.5" /> : <p className="mt-1 hidden text-xs text-text-secondary xl:block">{description}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <ul className="divide-y divide-neutral-border">
          {EVENTS.map((event) => (
            <EventRow key={event.kind} {...event} value={value} saved={saved} onChange={onChange} />
          ))}
          <li className={cn("py-3.5", ROW_GRID)}>
            <EventLabel title="Yeni Online Randevu Talebi" description="Web sitesinden randevu talebi geldiğinde." badge={<SoonBadge />} muted />
          </li>
        </ul>
        <p className="mt-3 flex items-start gap-2.5 text-[13px] text-text-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          İşlemlerin bildirimi, işlemi yapan kişiye gitmez; o bölümü görme yetkisi olan diğer ekip üyelerine gider.
        </p>
      </section>

      <SettingsSection
        title="Sessiz Saatler"
        description="Mesai dışında e-posta bildirimlerini durdurun."
        action={<SettingsToggle checked={value.quietHoursEnabled} onChange={(checked) => onChange({ ...value, quietHoursEnabled: checked })} ariaLabel="Sessiz saatleri kullan" />}
      >
        <div className={cn("transition-opacity", !value.quietHoursEnabled && "opacity-50")}>
          <QuietBand start={value.quietStart} end={value.quietEnd} />
          <div className="mt-5 grid grid-cols-2 items-end gap-4 sm:grid-cols-[160px_160px_minmax(0,1fr)]">
            <SettingsField label="Başlangıç">
              <input
                type="time"
                aria-label="Sessiz saat başlangıcı"
                value={value.quietStart}
                disabled={!value.quietHoursEnabled}
                onChange={(e) => onChange({ ...value, quietStart: e.target.value })}
                className={settingsInputClass}
              />
            </SettingsField>
            <SettingsField label="Bitiş">
              <input
                type="time"
                aria-label="Sessiz saat bitişi"
                value={value.quietEnd}
                disabled={!value.quietHoursEnabled}
                onChange={(e) => onChange({ ...value, quietEnd: e.target.value })}
                className={settingsInputClass}
              />
            </SettingsField>
            <p className="col-span-2 text-[13px] text-text-secondary sm:col-span-1">
              Bu saatler arasında e-posta gönderilmez. Uygulama içi bildirimler zil menüsünde birikir ve sabah görünür.
            </p>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection title="Ana Sayfa Hatırlatmaları" description="Ana sayfadaki Hatırlatmalar satırında hangi maddelerin görüneceğini seçin.">
        <div className="grid gap-x-12 md:grid-cols-2">
          {REMINDERS.map(({ id, title, description }) => (
            <SettingsToggleRow
              key={id}
              title={title}
              description={description}
              checked={value.reminders[id]}
              onChange={(checked) => onChange({ ...value, reminders: { ...value.reminders, [id]: checked } })}
            />
          ))}
        </div>
      </SettingsSection>
    </div>
  );
}

const minutesOf = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m || 0;
};

/** The day as a band of 24 hours, with the quiet hours dark. */
function QuietBand({ start, end }: { start: string; end: string }) {
  const [from, to] = [minutesOf(start), minutesOf(end)];
  // Quiet hours that pass midnight take both ends of the day.
  const parts = from === to ? [] : from < to ? [[from, to]] : [[0, to], [from, 1440]];
  const percent = (minutes: number) => `${(minutes / 1440) * 100}%`;
  return (
    <div role="img" aria-label={`Sessiz saatler: ${start} ile ${end} arası`}>
      <div className="relative h-10 overflow-hidden rounded-xl bg-status-warning-bg">
        {parts.map(([a, b]) => (
          <span key={a} className="absolute inset-y-0 bg-green-800" style={{ left: percent(a), width: percent(b - a) }} />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs tabular-nums text-text-secondary">
        {["00:00", "06:00", "12:00", "18:00", "24:00"].map((hour) => (
          <span key={hour}>{hour}</span>
        ))}
      </div>
    </div>
  );
}

function EventRow({ kind, description, value, saved, onChange }: (typeof EVENTS)[number] & BildirimlerTabProps) {
  const { preferenceId: id, title } = NOTIFICATION_EVENTS[kind];
  const row = preferenceRow(value, id) ?? { id, event: title, inApp: false, email: false, sms: false };
  const savedRow = preferenceRow(saved, id);
  const changed = row.inApp !== (savedRow?.inApp ?? false) || row.email !== (savedRow?.email ?? false);

  const setChannel = (channel: Channel, checked: boolean) => {
    const next = { ...row, [channel]: checked };
    // The row keeps its place, so switching back leaves nothing to save.
    const preferences = value.preferences.some((p) => p.id === id) ? value.preferences.map((p) => (p.id === id ? next : p)) : [...value.preferences, next];
    onChange({ ...value, preferences });
  };

  return (
    <li className={cn("py-3.5", ROW_GRID)}>
      <EventLabel
        title={title}
        description={description}
        badge={
          changed && <span className="rounded-full bg-status-info-bg px-2 py-0.5 text-[11px] font-semibold text-status-info-text">Değişti</span>
        }
      />
      <div className="mt-3 grid grid-cols-3 gap-2 sm:contents">
        {CHANNELS.map(({ id: channel, label, soon }) => (
          <div key={channel} className="flex flex-col items-start gap-1.5">
            <span className="text-xs text-text-secondary sm:hidden">{label}</span>
            <SettingsToggle
              checked={!soon && row[channel]}
              disabled={soon || !value.channels[channel]}
              onChange={(checked) => setChannel(channel, checked)}
              ariaLabel={`${title}, ${label}`}
            />
          </div>
        ))}
      </div>
    </li>
  );
}

function EventLabel({ title, description, badge, muted }: { title: string; description: string; badge?: React.ReactNode; muted?: boolean }) {
  return (
    <div className="min-w-0">
      <p className={cn("flex flex-wrap items-center gap-x-2 text-sm font-semibold", muted ? "text-text-secondary" : "text-text-primary")}>
        {title}
        {badge}
      </p>
      <p className="mt-0.5 text-[13px] text-text-secondary">{description}</p>
    </div>
  );
}
