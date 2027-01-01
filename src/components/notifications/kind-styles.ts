import {
  CalendarClock,
  CalendarPlus,
  CalendarX,
  ClipboardCheck,
  FlaskConical,
  Globe,
  Image as ImageIcon,
  ListChecks,
  Package,
  Wallet,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import type { NotificationKind } from "@/lib/notifications";

const GREEN = "bg-event-green-bg text-status-success-text";

/** Icon and tile colour of each event, in the bell panel and in Ayarlar > Bildirimler. */
export const KIND_STYLES: Record<NotificationKind, { icon: LucideIcon; tile: string }> = {
  appointment: { icon: CalendarPlus, tile: GREEN },
  "online-request": { icon: Globe, tile: "bg-status-info-bg text-status-info-text" },
  "appointment-moved": { icon: CalendarClock, tile: GREEN },
  "appointment-cancelled": { icon: CalendarX, tile: "bg-event-red-bg text-status-danger-text" },
  payment: { icon: Wallet, tile: "bg-event-yellow-bg text-status-warning-text" },
  overdue: { icon: WalletCards, tile: "bg-event-red-bg text-status-danger-text" },
  stock: { icon: Package, tile: "bg-status-warning-bg text-status-warning-text" },
  image: { icon: ImageIcon, tile: "bg-event-purple-bg text-text-body" },
  lab: { icon: FlaskConical, tile: "bg-status-warning-bg text-status-warning-text" },
  "health-form": { icon: ClipboardCheck, tile: "bg-status-info-bg text-status-info-text" },
  summary: { icon: ListChecks, tile: "bg-status-info-bg text-status-info-text" },
};
