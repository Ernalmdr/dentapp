import { maskPassportNo, maskTcNo } from "./mask";

/**
 * T.C. kimlik no by its two check digits. Foreigners' numbers (starting with 99) follow the same rule.
 * It only shows that the number was typed correctly, not that it belongs to the person.
 */
export function isValidTcNo(value: string): boolean {
  if (!/^[1-9]\d{10}$/.test(value)) return false;
  const d = [...value].map(Number);
  const odd = d[0] + d[2] + d[4] + d[6] + d[8];
  const even = d[1] + d[3] + d[5] + d[7];
  const tenth = (((odd * 7 - even) % 10) + 10) % 10;
  return d[9] === tenth && d[10] === (odd + even + tenth) % 10;
}

export const INVALID_TC_MESSAGE = "T.C. kimlik numarası geçerli değil. Lütfen rakamları kontrol ediniz.";

export interface Identity {
  label: string;
  value: string;
  masked: string;
}

/** The number a patient is identified by: T.C. kimlik no, or the passport of someone who has none. */
export function identityOf(ids: { tcNo?: string | null; passportNo?: string | null }): Identity {
  if (!ids.tcNo && ids.passportNo) return { label: "Pasaport No", value: ids.passportNo, masked: maskPassportNo(ids.passportNo) };
  return { label: "T.C. Kimlik No", value: ids.tcNo ?? "", masked: maskTcNo(ids.tcNo) };
}

/** The same as it is printed: label and masked number. */
export function maskedIdentity(ids: { tcNo?: string | null; passportNo?: string | null }): { label: string; value: string } {
  const { label, masked } = identityOf(ids);
  return { label, value: masked };
}
