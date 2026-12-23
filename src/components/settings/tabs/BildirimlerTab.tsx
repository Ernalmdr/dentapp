"use client";

import { Bell, CalendarClock, Home, Info, ListChecks, Mail, MessageSquare, Moon, type LucideIcon } from "lucide-react";
import { KIND_STYLES } from "@/components/notifications/kind-styles";
import { SettingsCard, SettingsField, SettingsToggle, SettingsToggleRow, settingsInputClass } from "@/components/settings/SettingsUI";
import { NOTIFICATION_EVENTS, preferenceRow, type NotificationKind } from "@/lib/notifications";
import type { NotificationSettings, ReminderSettings } from "@/lib/settings-types";
import { cn } from "@/lib/utils";

type Channel = keyof NotificationSettings["channels"];

const CHANNELS: { id: Channel; label: string; title: string; description: string; icon: LucideIcon; soon?: boolean }[] = [
  { id: "inApp", label: "Uygulama", title: "Uygulama İçi", description: "Zil menüsünde görünür.", icon: Bell },
  { id: "email", label: "E-posta", title: "E-posta", description: "Bildirimi alacak ekip üyelerinin hesap e-postasına gönderilir.", icon: Mail },
  { id: "sms", label: "SMS", title: "SMS", description: "SMS sağlayıcısı bağlandığında kullanılabilecek.", icon: MessageSquare, soon: true },
];

const EVENTS: { kind: NotificationKind; title: string; description: string }[] = [
  { kind: "appointment", title: "Yeni Randevu", description: "Takvime yeni randevu eklendiğinde." },
  { kind: "appointment-cancelled", title: "Randevu İptali", description: "Bir randevu iptal edildiğinde." },
  { kind: "appointment-moved", title: "Randevu Saati Değişikliği", description: "Randevunun tarihi veya saati değiştiğinde." },
  { kind: "payment", title: "Ödeme Alındı", description: "Hastadan tahsilat kaydedildiğinde." },
  { kind: "overdue", title: "Vadesi Geçen Ödeme", description: "Taksit veya ödeme vadesi geçtiğinde." },
  { kind: "stock", title: "Kritik Stok", description: "Bir ürün kritik seviyenin altına indiğinde." },
  { kind: "image", title: "Yeni Görüntü", description: "Hasta kartına görüntü yüklendiğinde." },
  { kind: "summary", title: "Günlük Randevu Özeti", description: "Her sabah 09:00'da günün randevu listesi." },
];

const REMINDERS: { id: keyof ReminderSettings; title: string; description: string }[] = [
  { id: "today", title: "Bugünkü randevular", description: "Bugünün randevu sayısı." },
  { id: "approval", title: "Onay bekleyen tedaviler", description: "Hastanın onayını bekleyen planlı tedaviler." },
  { id: "stock", title: "Kritik stok", description: "Eşiğin altına inen ürünler. Stok yetkisi olanlar görür." },
  { id: "expense", title: "Ödeme bekleyen giderler", description: "Ödenmemiş giderlerin sayısı ve toplamı. Fatura yetkisi olanlar görür." },
  { id: "receivable", title: "Bekleyen alacak", description: "Hastaların toplam borcu. Fatura yetkisi olanlar görür." },
];

const ROW_GRID = "sm:grid sm:grid-cols-[minmax(0,1fr)_repeat(3,72px)] sm:items-center";

interface BildirimlerTabProps {
  value: NotificationSettings;
  /** Last saved settings, to point out the rows that changed. */
  saved: NotificationSettings;
  onChange: (val: NotificationSettings) => void;
}

export default function BildirimlerTab({ value, saved, onChange }: BildirimlerTabProps) {
  return (
    <div className="space-y-6">
      <SettingsCard icon={Bell} title="Bildirim Kanalları" description="Bir kanalı kapatırsanız aşağıdaki tüm olaylar için o kanal susturulur.">
        <ul className="-my-3.5 divide-y divide-neutral-grid">
          {CHANNELS.map(({ id, title, description, icon: Icon, soon }) => (
            <li key={id} className="flex items-center gap-3 py-3.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-neutral-track text-text-body">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("flex items-center gap-2 text-[13px] font-medium", soon ? "text-text-secondary" : "text-text-primary")}>
                  {title}
                  {soon && <SoonBadge />}
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">{description}</p>
              </div>
              <SettingsToggle
                checked={!soon && value.channels[id]}
                disabled={soon}
                onChange={(checked) => onChange({ ...value, channels: { ...value.channels, [id]: checked } })}
                ariaLabel={title}
              />
            </li>
          ))}
        </ul>
      </SettingsCard>

      <SettingsCard icon={ListChecks} title="Olay ve Kanal Tercihleri" description="Her olay için bildirimin gideceği kanalları seçin.">
        <div className={cn("hidden border-b border-neutral-border pb-2.5 text-[11px] font-semibold text-text-secondary", ROW_GRID)}>
          <span>Bildirim Türü</span>
          {CHANNELS.map((c) => (
            <span key={c.id} className="text-center">
              {c.label}
            </span>
          ))}
        </div>
        <ul className="space-y-3 sm:space-y-0 sm:divide-y sm:divide-neutral-grid">
          {EVENTS.map((event) => (
            <EventRow key={event.kind} {...event} value={value} saved={saved} onChange={onChange} />
          ))}
          <li className={cn("flex items-center gap-3 rounded-xl border border-neutral-border p-3 sm:rounded-none sm:border-0 sm:px-0", ROW_GRID)}>
            <EventLabel icon={CalendarClock} tile="bg-neutral-track text-text-secondary" title="Yeni Online Randevu Talebi" description="Web sitesinden randevu talebi geldiğinde." badge={<SoonBadge />} muted />
          </li>
        </ul>
        <p className="mt-4 flex items-start gap-2.5 rounded-xl bg-status-info-bg px-3.5 py-3 text-xs text-status-info-text">
          <Info className="h-4 w-4 shrink-0" />
          İşlemlerin bildirimi, işlemi yapan kişiye gitmez; o bölümü görme yetkisi olan diğer ekip üyelerine gider.
        </p>
      </SettingsCard>

      <SettingsCard
        icon={Home}
        title="Ana Sayfa Hatırlatmaları"
        description="Ana sayfadaki Hatırlatmalar satırında hangi maddelerin görüneceğini seçin."
      >
        <div className="divide-y divide-neutral-grid">
          {REMINDERS.map(({ id, title, description }) => (
            <SettingsToggleRow
              key={id}
              title={title}
              description={description}
              checked={value.reminders[id]}
              onChange={(checked) => onChange({ ...value, reminders: { ...value.reminders, [id]: checked } })}
              noBorder
            />
          ))}
        </div>
      </SettingsCard>

      <SettingsCard icon={Moon} title="Sessiz Saatler" description="Mesai dışında e-posta bildirimlerini durdurun.">
        <SettingsToggleRow
          title="Sessiz Saatleri Kullan"
          checked={value.quietHoursEnabled}
          onChange={(checked) => onChange({ ...value, quietHoursEnabled: checked })}
          noBorder
        />
        <div className={cn("grid grid-cols-2 gap-3 pt-2 transition-opacity", !value.quietHoursEnabled && "opacity-50")}>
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
        </div>
        <p className="mt-3 text-xs text-text-secondary">
          Bu saatler arasında e-posta gönderilmez. Uygulama içi bildirimler zil menüsünde birikir ve sabah görünür.
        </p>
      </SettingsCard>
    </div>
  );
}

function EventRow({ kind, title, description, value, saved, onChange }: (typeof EVENTS)[number] & BildirimlerTabProps) {
  const id = NOTIFICATION_EVENTS[kind].preferenceId;
  const row = preferenceRow(value, id) ?? { id, event: title, inApp: false, email: false, sms: false };
  const savedRow = preferenceRow(saved, id);
  const changed = row.inApp !== (savedRow?.inApp ?? false) || row.email !== (savedRow?.email ?? false);
  const { icon, tile } = KIND_STYLES[kind];

  const setChannel = (channel: Channel, checked: boolean) => {
    const others = value.preferences.filter((p) => p.id !== id);
    onChange({ ...value, preferences: [...others, { ...row, event: title, [channel]: checked }] });
  };

  return (
    <li className={cn("rounded-xl border border-neutral-border p-3 sm:rounded-none sm:border-0 sm:px-0", ROW_GRID)}>
      <EventLabel
        icon={icon}
        tile={tile}
        title={title}
        description={description}
        badge={
          changed && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-status-warning-text">
              <span className="size-1.5 rounded-full bg-status-warning-dot" />
              Değişti
            </span>
          )
        }
      />
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-neutral-grid pt-3 sm:contents">
        {CHANNELS.map(({ id: channel, label, soon }) => (
          <div key={channel} className="flex flex-col items-center gap-1.5">
            <span className="text-[11px] text-text-secondary sm:hidden">{label}</span>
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

interface EventLabelProps {
  icon: LucideIcon;
  tile: string;
  title: string;
  description: string;
  badge?: React.ReactNode;
  muted?: boolean;
}

function EventLabel({ icon: Icon, tile, title, description, badge, muted }: EventLabelProps) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", tile)}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className={cn("flex flex-wrap items-center gap-x-2 text-[13px] font-medium", muted ? "text-text-secondary" : "text-text-primary")}>
          {title}
          {badge}
        </p>
        <p className="mt-0.5 text-xs text-text-secondary">{description}</p>
      </div>
    </div>
  );
}

function SoonBadge() {
  return <span className="rounded-full bg-neutral-track px-2 py-0.5 text-[10px] font-medium text-text-secondary">Yakında</span>;
}
