// ============================================================
// DentaSphere — Shared Type Definitions
// ============================================================

export interface Patient {
  id: string;
  hsNo: string;
  firstName: string;
  lastName: string;
  /** Gender, birth date (so age) and both numbers can be missing on patients imported from another program. */
  gender?: "Erkek" | "Kadın";
  age?: number;
  birthDate?: string;
  /** A patient without one is identified by `passportNo` (see identityOf in identity.ts). */
  tcNo?: string;
  passportNo?: string;
  /** Empty when unknown. */
  phone: string;
  email?: string;
  avatar?: string;
  status: PatientStatus;
  lastTreatment?: string;
  registrationDate: string;
  dentist?: string;
  bloodGroup?: string;
  profession?: string;
  address?: string;
  city?: string;
  district?: string;
  country?: string;
  postalCode?: string;
  nationality?: string;
  secondPhone?: string;
  landline?: string;
  institution?: string;
  family?: string;
  patientGroup?: string;
  relativeName?: string;
  relativePhone?: string;
  referredBy?: string;
  controlPeriod?: string;
  tariff?: string;
  currency?: string;
  specialCode1?: string;
  specialCode2?: string;
  /** Critical health information for lists, e.g. "Penisilin Alerjisi". Only sent to members with clinical access. */
  criticalInfo?: string[];
}

/** Dates worked out from the patient's other records, for the top of their card. */
export interface PatientSummary {
  /** ISO instant */
  nextAppointment: string | null;
  /** ISO instant */
  lastTreatment: string | null;
  /** YYYY-MM-DD; missing for members who may not see the account. */
  lastPayment?: string | null;
}

export type PatientStatus = "Aktif Tedavi" | "Takip" | "Tamamlandı" | "Arşiv";

export interface Appointment {
  id: string;
  time: string;
  patientName: string;
  treatment: string;
  status: AppointmentStatus;
}

export type AppointmentStatus =
  | "Tamamlandı"
  | "Devam Ediyor"
  | "Bekliyor";

export interface StatCardData {
  title: string;
  value: string | number;
  change: string;
  changeType: "positive" | "negative";
  icon: string;
  subtitle?: string;
}

export interface TreatmentRecord {
  id: string;
  date: string;
  toothNo: number;
  treatment: string;
  dentist: string;
  total: number;
  currency: string;
}

export interface InvoiceItem {
  id: string;
  date: string;
  toothNo: number;
  treatment: string;
  dentist: string;
  amount: number;
  discountPercent: number;
  discount: number;
  withholdingPercent: number;
  withholding: number;
  vatPercent: number;
  vat: number;
  total: number;
  currency: string;
}

export interface Payment {
  id: string;
  date: string;
  paymentType: string;
  dentist: string;
  amount: number;
  currency: string;
}

export interface PrescriptionItem {
  id: string;
  medicine: string;
  dosage: string;
  usage: string;
  description: string;
}

export interface Note {
  id: string;
  /** ISO timestamp of creation. */
  date: string;
  content: string;
  authorName?: string;
}

export interface TreatmentPrice {
  name: string;
  price: number;
  currency: string;
}

export interface SidebarItem {
  name: string;
  href: string;
  icon: string;
}
