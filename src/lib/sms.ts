// SMS rules shared by the server (sending) and the settings page (preview). Pure, so they can be tested.

/** The clinic's SMS account as the settings page shows it; the password never leaves the server. */
export interface SmsAccount {
  username: string;
  header: string;
  /** Last run that had a reminder to send, and what came of it. */
  lastRunAt: string | null;
  lastSentCount: number;
  lastError: string | null;
}

export interface SmsAccountState {
  /** False in the shared demo clinic, which can never send. */
  available: boolean;
  account: SmsAccount | null;
}

/** A Turkish mobile number as "5XXXXXXXXX"; null for landlines, foreign and mistyped numbers. */
export function toMobileNumber(phone: string): string | null {
  return /^(?:(?:00)?90|0)?(5\d{9})$/.exec(phone.replace(/\D/g, ""))?.[1] ?? null;
}

/** Names no patient and no health detail: the number may belong to someone else by now. */
export const healthFormSmsText = (clinicName: string, url: string) => `${clinicName}: Muayene öncesi sağlık formunuzu doldurun: ${url}`;

export const healthFormCodeText = (clinicName: string, code: string) => `${clinicName}: Sağlık formu kodunuz ${code}. Kodu kimseyle paylaşmayın.`;

/** Answer to an online booking request. Names no patient and no treatment: the number was not verified. */
export const bookingApprovedText = (clinicName: string, when: string, dentist: string) => `${clinicName}: Randevunuz onaylandı. ${when}, ${dentist}.`;

export const bookingDeclinedText = (clinicName: string, when: string, clinicPhone: string) =>
  `${clinicName}: ${when} için randevu talebiniz onaylanamadı. Başka bir saat için ${clinicPhone ? `bizi arayın: ${clinicPhone}` : "bizi arayabilirsiniz"}.`;

/** These letters take two places in a Turkish SMS. */
const DOUBLE_LETTERS = /[çğışĞİŞ]/g;
const SINGLE_SMS_LENGTH = 150;
const PART_LENGTH = 148;

/** About how many SMS a text is billed as. Providers add their own code at the end, so the limits are below 160. */
export function smsCount(text: string): number {
  const length = text.length + (text.match(DOUBLE_LETTERS)?.length ?? 0);
  return length <= SINGLE_SMS_LENGTH ? 1 : Math.ceil(length / PART_LENGTH);
}
