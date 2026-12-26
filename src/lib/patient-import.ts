// Reading patients out of another program's list (Excel/CSV): which column is what,
// what each cell means and which patients are already here. Pure; shared by the
// import page (preview) and src/lib/server/patient-import.ts (the actual check).

import { z } from "zod";
import { isValidTcNo } from "./identity";
import { foldSearch } from "./search-text";
import type { Patient } from "./types";

/** Patients sent to the server in one request. */
export const IMPORT_BATCH = 500;

/** Fields a column can be matched to, with the headings other programs use for them (compared by `headingKey`). */
export const IMPORT_FIELDS = {
  fullName: { label: "Ad Soyad (tek sütun)", headings: ["ad soyad", "adı soyadı", "adsoyadı", "isim soyisim", "ismi soyismi", "hasta adı soyadı", "hasta ad soyad", "hasta", "full name", "name"] },
  firstName: { label: "Ad", headings: ["ad", "adı", "isim", "ismi", "hasta adı", "first name"] },
  lastName: { label: "Soyad", headings: ["soyad", "soyadı", "soyisim", "soyismi", "hasta soyadı", "last name", "surname"] },
  tcNo: { label: "T.C. Kimlik No", headings: ["tc", "tc no", "tckn", "tc kimlik", "tc kimlik no", "tc kimlik numarası", "kimlik no", "kimlik numarası", "tc no / pasaport no"] },
  passportNo: { label: "Pasaport No", headings: ["pasaport", "pasaport no", "pasaport numarası", "yabancı kimlik no", "passport", "passport no"] },
  birthDate: { label: "Doğum Tarihi", headings: ["doğum tarihi", "doğum tar", "d tarihi", "dtarihi", "doğum", "birth date", "date of birth"] },
  gender: { label: "Cinsiyet", headings: ["cinsiyet", "cinsiyeti", "cins", "gender", "sex"] },
  phone: { label: "Cep Telefonu", headings: ["telefon", "telefon no", "telefon numarası", "tel", "tel no", "cep", "cep tel", "cep telefonu", "cep telefon", "cep no", "gsm", "gsm no", "mobil", "mobil telefon", "telefon 1", "tel 1", "phone", "mobile"] },
  secondPhone: { label: "İkinci Telefon", headings: ["ikinci telefon", "telefon 2", "tel 2", "cep 2", "cep telefonu 2", "gsm 2", "diğer telefon"] },
  landline: { label: "Sabit Telefon", headings: ["sabit telefon", "ev telefonu", "ev tel", "ev telefon", "sabit tel", "iş telefonu", "iş tel"] },
  email: { label: "E-posta", headings: ["e-posta", "e-posta adresi", "email", "e-mail", "mail", "mail adresi"] },
  address: { label: "Adres", headings: ["adres", "adresi", "ev adresi", "açık adres", "address"] },
  district: { label: "İlçe", headings: ["ilçe", "ilçesi", "semt"] },
  city: { label: "Şehir", headings: ["şehir", "il", "ili", "city"] },
  postalCode: { label: "Posta Kodu", headings: ["posta kodu", "pk"] },
  country: { label: "Ülke", headings: ["ülke", "country"] },
  nationality: { label: "Uyruk", headings: ["uyruk", "uyruğu", "nationality"] },
  profession: { label: "Meslek", headings: ["meslek", "mesleği"] },
  bloodGroup: { label: "Kan Grubu", headings: ["kan grubu", "kan gr", "kan"] },
  institution: { label: "Kurum", headings: ["kurum", "kurumu", "çalıştığı kurum", "anlaşmalı kurum", "sigorta"] },
  dentist: { label: "Dişhekimi", headings: ["hekim", "hekimi", "doktor", "doktoru", "dişhekimi", "diş hekimi"] },
  relativeName: { label: "Yakınının Adı", headings: ["yakını", "yakınının adı", "yakın adı", "veli", "veli adı"] },
  relativePhone: { label: "Yakınının Telefonu", headings: ["yakınının telefonu", "yakın telefonu", "yakın tel", "yakınının tel", "veli telefonu"] },
  referredBy: { label: "Referans", headings: ["referans", "refere eden", "yönlendiren", "tavsiye eden"] },
  patientGroup: { label: "Grup", headings: ["grup", "grubu", "hasta grubu"] },
  registrationDate: { label: "Kayıt Tarihi", headings: ["kayıt tarihi", "kayıt tar", "ilk kayıt", "açılış tarihi", "oluşturma tarihi", "ilk geliş tarihi"] },
  specialCode1: { label: "Özel Kod 1 (Eski Dosya No)", headings: ["dosya no", "dosya numarası", "protokol no", "protokol", "hasta no", "hasta kodu", "hasta numarası", "kart no", "özel kod", "özel kod 1"] },
  specialCode2: { label: "Özel Kod 2", headings: ["özel kod 2"] },
} as const satisfies Record<string, { label: string; headings: readonly string[] }>;

export type ImportField = keyof typeof IMPORT_FIELDS;
export const IMPORT_FIELD_KEYS = Object.keys(IMPORT_FIELDS) as ImportField[];
/** For every column of the file, the field it fills; null when the column is left out. */
export type ColumnMapping = (ImportField | null)[];

type TextField = Exclude<ImportField, "fullName" | "firstName" | "lastName" | "tcNo" | "passportNo" | "birthDate" | "gender" | "phone" | "email" | "bloodGroup" | "registrationDate">;

/** A patient as read from the file. Missing facts are null; only the name is always there. */
export type ImportedPatient = {
  firstName: string;
  lastName: string;
  tcNo: string | null;
  passportNo: string | null;
  birthDate: string | null;
  gender: Patient["gender"] | null;
  phone: string | null;
  email: string | null;
  bloodGroup: string | null;
  registrationDate: string | null;
} & Partial<Record<TextField, string>>;

const headingKey = (text: string) => foldSearch(text).replace(/[^a-z0-9]/g, "");

const FIELD_BY_HEADING = new Map<string, ImportField>(
  IMPORT_FIELD_KEYS.flatMap((field) => IMPORT_FIELDS[field].headings.map((h) => [headingKey(h), field] as const)),
);

/** Matches columns to fields by their headings; a field goes to the first column that names it. */
export function guessMapping(headings: string[]): ColumnMapping {
  const used = new Set<ImportField>();
  const mapping = headings.map((heading) => {
    const field = FIELD_BY_HEADING.get(headingKey(heading));
    if (!field || used.has(field)) return null;
    used.add(field);
    return field;
  });
  // "Hasta Adı" without a surname column holds the whole name; with both parts there is no need for the whole.
  if (used.has("firstName") && !used.has("lastName") && !used.has("fullName")) return mapping.map((f) => (f === "firstName" ? "fullName" : f));
  if (used.has("firstName") && used.has("lastName")) return mapping.map((f) => (f === "fullName" ? null : f));
  return mapping;
}

const HEADING_SEARCH_ROWS = 15;

/** Index of the row with the column headings (report titles may stand above it), or null when no row looks like one. */
export function findHeadingRow(rows: string[][]): number | null {
  const scores = rows.slice(0, HEADING_SEARCH_ROWS).map((row) => guessMapping(row).filter(Boolean).length);
  const best = Math.max(0, ...scores);
  return best > 0 ? scores.indexOf(best) : null;
}

/** Why the columns chosen cannot make a patient yet, or null. */
export const mappingProblem = (mapping: ColumnMapping): string | null =>
  mapping.includes("fullName") || (mapping.includes("firstName") && mapping.includes("lastName"))
    ? null
    : "Aktarmak için ad ve soyad sütunlarını seçiniz.";

const isRealDate = (iso: string) => {
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso;
};
/** Day 0 of Excel's day numbers. */
const EXCEL_EPOCH = Date.UTC(1899, 11, 30);
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * "05.12.1984", "5/12/84", "1984-12-05 00:00" or Excel's day number as "1984-12-05"; null when it is not
 * a date between 1900 and `today`. The day comes first, as in Turkey; "12/31/1984" is refused, not guessed.
 */
export function parseDate(text: string, today: string): string | null {
  const value = text.trim();
  let iso: string | null = null;
  const dayFirst = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?:\s.*)?$/.exec(value);
  const yearFirst = /^(\d{4})[./-](\d{1,2})[./-](\d{1,2})(?:[\sT].*)?$/.exec(value);
  if (dayFirst) {
    const [, day, month, year] = dayFirst;
    const century = year.length === 4 ? "" : Number(year) > Number(today.slice(2, 4)) ? "19" : "20";
    iso = `${century}${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  } else if (yearFirst) {
    iso = `${yearFirst[1]}-${yearFirst[2].padStart(2, "0")}-${yearFirst[3].padStart(2, "0")}`;
  } else if (/^\d{5}$/.test(value)) {
    iso = new Date(EXCEL_EPOCH + Number(value) * DAY_MS).toISOString().slice(0, 10);
  }
  return iso && isRealDate(iso) && iso >= "1900-01-01" && iso <= today ? iso : null;
}

/** Turkish numbers as the app writes them ("+905321234567"), foreign ones with "+"; null when there are too few digits. */
export function parsePhone(text: string): string | null {
  const digits = text.replace(/\D/g, "").replace(/^00/, "");
  const local = digits.replace(/^(90|0)(?=\d{10}$)/, "");
  if (/^[2-5]\d{9}$/.test(local)) return `+90${local}`;
  if (digits.length < 7 || digits.length > 15) return null;
  return /^\s*(\+|00)/.test(text) ? `+${digits}` : digits;
}

const GENDERS: Record<string, Patient["gender"]> = {
  e: "Erkek", erkek: "Erkek", bay: "Erkek", m: "Erkek", male: "Erkek",
  k: "Kadın", kadin: "Kadın", bayan: "Kadın", kiz: "Kadın", f: "Kadın", female: "Kadın",
};

/** "a rh +", "A(+)", "0 RH POZİTİF" as the patient card lists them; other writings stay as they are. */
function parseBloodGroup(text: string): string {
  const key = foldSearch(text).replace(/pozitif|poz/g, "+").replace(/negatif|neg/g, "-").replace(/rh|[\s().]/g, "").replace(/^o/, "0");
  const match = /^(ab|a|b|0)([+-])$/.exec(key);
  return match ? `${match[1].toUpperCase()} Rh(${match[2]})` : text;
}

const MAX_LENGTH = { firstName: 100, lastName: 100, address: 500, other: 200 };
const email = z.email().max(200);

/** As the card stores it: capitals without spaces. */
function parsePassportNo(text: string): string | null {
  const value = text.replace(/\s/g, "").toUpperCase();
  return /^[A-Z0-9]{5,20}$/.test(value) ? value : null;
}

/** Several numbers in one cell: "0532 … / 0212 …". */
const splitPhones = (text: string) => text.split(/[/;,|\n]/).map((p) => p.trim()).filter(Boolean);

/** One row of the file as a patient, with a note for every cell that could not be used. `patient` is null without a name. */
export function readRow(cells: string[], mapping: ColumnMapping, today: string): { patient: ImportedPatient | null; notes: string[] } {
  const notes: string[] = [];
  const raw: Partial<Record<ImportField, string>> = {};
  mapping.forEach((field, i) => {
    // A leading ' keeps spreadsheets from running a cell as a formula (see toCsv); it is not part of the value.
    const value = (cells[i] ?? "").trim().replace(/^'(?=[=+\-@])/, "");
    if (field && value) raw[field] = value;
  });

  const { fullName, firstName, lastName, tcNo: tcText, passportNo: passportText, birthDate, gender, phone, email: mail, bloodGroup, registrationDate, ...texts } = raw;
  const words = (fullName ?? "").split(/\s+/).filter(Boolean);
  const first = firstName ?? words.slice(0, -1).join(" ");
  const last = lastName ?? words.at(-1) ?? "";
  if (!first || !last) return { patient: null, notes: [words.length === 1 ? "Soyad yok." : "Ad veya soyad yok."] };

  /** The parsed value, or null and a note that the card's field stays empty. */
  const parsed = <T,>(field: ImportField, text: string | undefined, parse: (text: string) => T | null): T | null => {
    const value = text === undefined ? null : parse(text);
    if (text !== undefined && value === null) notes.push(`${IMPORT_FIELDS[field].label} anlaşılamadı, boş bırakılacak: "${text}".`);
    return value;
  };
  const cut = (field: ImportField, text: string, max: number) => {
    if (text.length > max) notes.push(`${IMPORT_FIELDS[field].label} çok uzun, ilk ${max} karakteri alınacak.`);
    return text.slice(0, max);
  };

  const [phone1, phone2] = splitPhones(phone ?? "");
  if (phone2 && !texts.secondPhone) texts.secondPhone = phone2;
  for (const field of ["secondPhone", "landline", "relativePhone"] as const) {
    if (texts[field]) texts[field] = parsePhone(texts[field]) ?? texts[field];
  }

  // Some programs keep passports in the T.C. column.
  const passportInTc = !passportText && tcText && /[a-z]/i.test(tcText) && parsePassportNo(tcText);
  return {
    patient: {
      ...Object.fromEntries((Object.keys(texts) as TextField[]).map((f) => [f, cut(f, texts[f]!, f === "address" ? MAX_LENGTH.address : MAX_LENGTH.other)])),
      firstName: cut("firstName", first, MAX_LENGTH.firstName),
      lastName: cut("lastName", last, MAX_LENGTH.lastName),
      tcNo: passportInTc ? null : parsed("tcNo", tcText, (t) => {
        const digits = t.replace(/\s/g, "");
        return isValidTcNo(digits) ? digits : null;
      }),
      passportNo: passportInTc || parsed("passportNo", passportText, parsePassportNo),
      birthDate: parsed("birthDate", birthDate, (t) => parseDate(t, today)),
      gender: parsed("gender", gender, (t) => GENDERS[headingKey(t)] ?? null),
      phone: parsed("phone", phone1, parsePhone),
      email: parsed("email", mail, (t) => (email.safeParse(t).success ? t : null)),
      bloodGroup: bloodGroup ? cut("bloodGroup", parseBloodGroup(bloodGroup), MAX_LENGTH.other) : null,
      registrationDate: parsed("registrationDate", registrationDate, (t) => parseDate(t, today)),
    },
    notes,
  };
}

/** What tells one patient from another. */
export interface PersonKey {
  firstName: string;
  lastName: string;
  tcNo?: string | null;
  passportNo?: string | null;
  birthDate?: string | null;
  phone?: string | null;
}

/**
 * Whether two patients with the same name are one: the birth date decides or, without one, the phone.
 * Null when they have no fact in common to compare; two bare names count as one patient, so that sending
 * the same list again does not double them.
 */
function isSamePerson(a: PersonKey, b: PersonKey): boolean | null {
  if (a.tcNo && b.tcNo) return a.tcNo === b.tcNo;
  if (a.birthDate && b.birthDate) return a.birthDate === b.birthDate;
  const [phoneA, phoneB] = [a.phone, b.phone].map((p) => (p ? parsePhone(p) : null));
  if (phoneA && phoneB) return phoneA === phoneB;
  return [a, b].some((p) => p.tcNo || p.passportNo || p.birthDate || p.phone) ? null : true;
}

const nameKey = (p: PersonKey) => foldSearch(`${p.firstName} ${p.lastName}`).trim().replace(/\s+/g, " ");

const numberKeys = (p: PersonKey) => [p.tcNo && `tc:${p.tcNo}`, p.passportNo && `passport:${p.passportNo}`].filter((key): key is string => Boolean(key));

/** The patients seen so far, for finding a new one among thousands. */
export class PersonIndex<T extends PersonKey> {
  private byNumber = new Map<string, T>();
  private byName = new Map<string, T[]>();

  constructor(people: Iterable<T> = []) {
    for (const person of people) this.add(person);
  }

  add(person: T) {
    for (const key of numberKeys(person)) this.byNumber.set(key, person);
    const key = nameKey(person);
    this.byName.set(key, [...(this.byName.get(key) ?? []), person]);
  }

  /** The same patient, found by T.C. or passport number or by name with a matching birth date or phone. */
  find(person: PersonKey): T | undefined {
    const key = numberKeys(person).find((k) => this.byNumber.has(k));
    return (key ? this.byNumber.get(key) : undefined) ?? this.byName.get(nameKey(person))?.find((other) => isSamePerson(person, other));
  }

  /** Someone with the same name who may or may not be this patient. */
  findNamesake(person: PersonKey): T | undefined {
    return this.byName.get(nameKey(person))?.find((other) => isSamePerson(person, other) === null);
  }
}

/** ready: goes in. warning: goes in, but a cell is left out or someone has the same name. duplicate / error: stays out. */
export type RowState = "ready" | "warning" | "duplicate" | "error";

export interface CheckedRow {
  /** Row number as the spreadsheet shows it. */
  line: number;
  cells: string[];
  state: RowState;
  notes: string[];
  patient: ImportedPatient | null;
}

/** Reads every row and marks the ones that are already in the clinic or earlier in the file. `firstLine`: row number of rows[0]. */
export function checkRows(rows: string[][], firstLine: number, mapping: ColumnMapping, existing: PersonKey[], today: string): CheckedRow[] {
  const known = new PersonIndex<PersonKey & { line?: number }>(existing);
  return rows.flatMap((cells, i): CheckedRow[] => {
    if (cells.every((cell) => !cell.trim())) return [];
    const line = firstLine + i;
    const { patient, notes } = readRow(cells, mapping, today);
    if (!patient) return [{ line, cells, state: "error", notes, patient }];
    const same = known.find(patient);
    if (same) return [{ line, cells, state: "duplicate", notes: [same.line ? `${same.line}. satırdaki hastayla aynı.` : "Bu hasta zaten kayıtlı."], patient }];
    const namesake = known.findNamesake(patient);
    if (namesake) notes.push(`${namesake.line ? `${namesake.line}. satırda` : "Kliniğinizde"} aynı adlı bir hasta var, aynı kişi olabilir.`);
    known.add({ ...patient, line });
    return [{ line, cells, state: notes.length > 0 ? "warning" : "ready", notes, patient }];
  });
}

export const willImport = (row: CheckedRow): row is CheckedRow & { patient: ImportedPatient } => row.state === "ready" || row.state === "warning";

/** What happens to the row, as a status badge. */
export const ROW_STATE_LABELS: Record<RowState, string> = {
  ready: "Aktarılacak",
  warning: "Kontrol Ediniz",
  duplicate: "Tekrar",
  error: "Ad Soyad Yok",
};
