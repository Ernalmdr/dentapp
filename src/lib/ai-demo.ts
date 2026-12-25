import { CalendarDays, FileText, ImageIcon, MessageSquare, Pill, Users, type LucideIcon } from "lucide-react";

// Sample content of the AI Destek screens. No model is connected: the pages exist only in the demo
// (SHOW_SIMULATIONS) and every answer below is written by hand. Questions typed by the user are
// answered from the clinic's records by fixed rules (src/lib/clinic-assistant.ts).

export type AnswerBlock =
  | { type: "text"; text: string }
  | { type: "table"; head: string[]; rows: string[][] }
  /** Suggested appointment times; picking one opens the appointment form. */
  | { type: "slots"; slots: SlotChoice[] };

export interface SlotChoice {
  label: string;
  /** Fills in the form; the hand-written samples have none. */
  preset?: { date: string; time: string; dentistId: string };
}

export type ChatMessage =
  | { role: "user"; text: string }
  /** `live`: worked out from the clinic's records, not a sample. */
  | { role: "assistant"; blocks: AnswerBlock[]; live?: boolean };

export interface Conversation {
  id: string;
  title: string;
  icon: LucideIcon;
  group: "Bugün" | "Dün" | "Bu Hafta";
  messages: ChatMessage[];
  /** HS number of the patient the conversation is about. */
  hsNo?: string;
  /** Records the sample answers refer to. */
  sources?: string[];
}

export const XRAY_PATH = "/ai-destek/rontgen";

export const SAMPLE_CONVERSATIONS: Conversation[] = [
  {
    id: "tedavi-ozeti",
    title: "Mahir Açıkkalın Tedavi Özeti",
    icon: MessageSquare,
    group: "Bugün",
    hsNo: "HS-10248",
    sources: ["Oral (Ağız): 3 tedavi", "Hesap: alınan ödemeler", "Randevular: bu hafta"],
    messages: [
      { role: "user", text: "Mahir Açıkkalın'ın son tedavilerini özetler misin?" },
      {
        role: "assistant",
        blocks: [
          { type: "text", text: "Mahir Açıkkalın için son üç tedavi kaydı:" },
          {
            type: "table",
            head: ["Tarih", "Diş", "Tedavi", "Tutar"],
            rows: [
              ["12.09.2026", "36", "Kanal Tedavisi", "4.500,00 ₺"],
              ["26.08.2026", "16", "Dolgu", "1.200,00 ₺"],
              ["14.08.2026", "25", "İmplant", "18.000,00 ₺"],
            ],
          },
          { type: "text", text: "Toplam tedavi tutarı 23.700,00 ₺. Tahsilat durumunu Hesap sekmesinden kontrol etmenizi öneririm." },
        ],
      },
      { role: "user", text: "Kanal tedavisinden sonra kontrol için bu hafta uygun saat öner." },
      {
        role: "assistant",
        blocks: [
          { type: "text", text: "36 numaralı dişteki kanal tedavisinden sonra kontrol için uygun saatler:" },
          { type: "slots", slots: [{ label: "Perşembe 11:30" }, { label: "Cuma 11:00" }, { label: "Cuma 14:30" }] },
          { type: "text", text: "Saatlerden birini seçtiğinizde randevu formu açılır; kaydetmeden önce onayınız istenir." },
        ],
      },
    ],
  },
  {
    id: "bilgilendirme",
    title: "Kanal Tedavisi Bilgilendirme Metni",
    icon: FileText,
    group: "Dün",
    messages: [
      { role: "user", text: "Kanal tedavisi sonrası hastaya gönderilecek kısa bir bilgilendirme metni yaz." },
      {
        role: "assistant",
        blocks: [
          {
            type: "text",
            text: "Merhaba, bugün kanal tedaviniz tamamlandı. Uyuşukluk geçene kadar bir şey yememenizi öneririz. İlk birkaç gün hafif hassasiyet olabilir. Kalıcı dolgu veya kaplama yapılana kadar o tarafla sert yiyecek çiğnemeyin. Şiddetli ağrı, şişlik veya ateş olursa kliniğimizi arayın.",
          },
        ],
      },
    ],
  },
  {
    id: "randevu-ozeti",
    title: "Haftalık Randevu Özeti",
    icon: CalendarDays,
    group: "Dün",
    messages: [
      { role: "user", text: "Bu haftanın randevularını özetle." },
      {
        role: "assistant",
        blocks: [
          {
            type: "table",
            head: ["Gün", "Randevu", "Boş Saat"],
            rows: [
              ["Pazartesi", "6", "2"],
              ["Salı", "5", "3"],
              ["Çarşamba", "7", "1"],
              ["Perşembe", "4", "4"],
              ["Cuma", "3", "5"],
            ],
          },
          { type: "text", text: "En yoğun gün çarşamba. Yeni randevular için uygun saatler:" },
          { type: "slots", slots: [{ label: "Perşembe 14:00" }, { label: "Cuma 10:00" }, { label: "Cuma 15:30" }] },
        ],
      },
    ],
  },
  {
    id: "ilac-etkilesimi",
    title: "Reçete İçin İlaç Etkileşimi",
    icon: Pill,
    group: "Bu Hafta",
    messages: [
      { role: "user", text: "Varfarin kullanan hastaya amoksisilin yazarken nelere dikkat etmeliyim?" },
      {
        role: "assistant",
        blocks: [
          {
            type: "text",
            text: "Birlikte kullanımda INR yükselebilir ve kanama riski artabilir. Hastanın takip eden hekimiyle görüşülmesi ve INR kontrolünün planlanması önerilir. Reçeteden önce hastanın anamnezindeki alerji ve ilaç bölümlerini kontrol edin.",
          },
        ],
      },
    ],
  },
  {
    id: "takip-listesi",
    title: "Takip Hastaları Listesi",
    icon: Users,
    group: "Bu Hafta",
    messages: [
      { role: "user", text: "Takipte olan hastaları listele." },
      {
        role: "assistant",
        blocks: [
          {
            type: "table",
            head: ["Hasta", "Son Tedavi"],
            rows: [
              ["Deniz Yılmaz", "Kanal Tedavisi"],
              ["Can Demir", "Diş Çekimi"],
            ],
          },
        ],
      },
    ],
  },
];

export interface QuickTask {
  title: string;
  description: string;
  icon: LucideIcon;
  /** Page that does the task, or the sample conversation that shows it. */
  target: { href: string } | { conversationId: string };
}

export const QUICK_TASKS: QuickTask[] = [
  { title: "Röntgen Analizi", description: "Panoramik, bitewing veya periapikal filmdeki bulguları işaretler.", icon: ImageIcon, target: { href: XRAY_PATH } },
  { title: "Hasta Notunu Özetle", description: "Hastanın notlarından ve tedavilerinden kısa özet çıkarır.", icon: FileText, target: { conversationId: "tedavi-ozeti" } },
  { title: "Bilgilendirme Metni Yaz", description: "Tedavi sonrası hastaya gönderilecek sade bir metin hazırlar.", icon: MessageSquare, target: { conversationId: "bilgilendirme" } },
  { title: "Randevu Planla", description: "Tedavi planına göre uygun randevu saatlerini önerir.", icon: CalendarDays, target: { conversationId: "randevu-ozeti" } },
];

const TITLE_LENGTH = 40;

/** A new conversation started by the user's first message. */
export function startConversation(id: string, text: string, hsNo?: string): Conversation {
  const title = text.length > TITLE_LENGTH ? `${text.slice(0, TITLE_LENGTH).trimEnd()}…` : text;
  return { id, title, icon: MessageSquare, group: "Bugün", hsNo, messages: [{ role: "user", text }] };
}

export interface XrayFinding {
  toothNo: number;
  description: string;
  confidence: "Orta" | "Yüksek";
  /** Marker position on the film, in percent. */
  x: number;
  y: number;
}

export const SAMPLE_XRAY = {
  src: "/images/figma/xray1.png",
  type: "Panoramik",
  summary: "3 olası bulgu işaretlendi. Kemik seviyesi genel olarak normal görünüyor.",
  findings: [
    { toothNo: 36, description: "Kök ucunda radyolüsent alan şüphesi. Periapikal lezyon açısından klinik muayene önerilir.", confidence: "Orta", x: 76, y: 66 },
    { toothNo: 46, description: "Okluzal yüzeyde derin çürük şüphesi.", confidence: "Yüksek", x: 25, y: 64 },
    { toothNo: 38, description: "Gömülü yirmi yaş dişi görünümü.", confidence: "Yüksek", x: 91, y: 57 },
  ] satisfies XrayFinding[] as XrayFinding[],
};
