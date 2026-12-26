import type { Patient } from "./types";

/** Lower case without Turkish letters or accents, so "acikkalin" finds "Açıkkalın". */
export const foldSearch = (text: string) =>
  text
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");

const digits = (text: string) => text.replace(/\D/g, "");
/** Without the country code or leading zero: "0532 …", "+90 532 …" and "532 …" are one number. */
const localNumber = (number: string) => number.replace(/^(00?90|90|0)/, "");
const MIN_DIGITS = 3;

/** Whether the search text is part of the patient's name or file number, the passport number, or of the phone or T.C. number however it is spaced. */
export function matchesPatient(patient: Pick<Patient, "firstName" | "lastName" | "hsNo" | "phone" | "tcNo" | "passportNo">, query: string): boolean {
  const text = foldSearch(query.trim());
  if (foldSearch(`${patient.firstName} ${patient.lastName}`).includes(text) || foldSearch(patient.hsNo).includes(text)) return true;
  if (patient.passportNo && text.length >= MIN_DIGITS && foldSearch(patient.passportNo).includes(text.replace(/\s/g, ""))) return true;
  const number = digits(query);
  if (number.length < MIN_DIGITS || /\p{L}/u.test(query)) return false;
  const phone = digits(patient.phone);
  const local = localNumber(number);
  return phone.includes(number) || (local.length >= MIN_DIGITS && phone.includes(local)) || Boolean(patient.tcNo?.includes(number));
}
