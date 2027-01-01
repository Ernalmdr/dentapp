import type { EarningsBasis } from "./earnings";
import type { AssistantProtocol } from "./assistant-protocols";
import type { EducationGuide } from "./education-guides";
import type { Medicine } from "./medicines";

export type SettingsTabId =
  | "klinik"
  | "kullanicilar"
  | "bildirimler"
  | "randevu"
  | "fatura"
  | "tedavi"
  | "rontgen"
  | "ai"
  | "gorunum"
  | "guvenlik"
  | "yedekleme";

export interface WorkingDayHours {
  day: string;
  enabled: boolean;
  start: string;
  end: string;
}

export interface ClinicInfoSettings {
  logoUrl: string | null;
  clinicName: string;
  phone: string;
  authorizedPerson: string;
  email: string;
  taxOffice: string;
  website: string;
  taxNumber: string;
  cityDistrict: string;
  address: string;
  workingHours: WorkingDayHours[];
  lunchStart: string;
  lunchEnd: string;
}

export interface UserMember {
  id: string;
  initials: string;
  name: string;
  title: string;
  email?: string;
  role: string;
  status: "Aktif" | "Bekliyor" | "Pasif";
  lastLogin: string;
}

export interface NotificationPreferenceRow {
  id: string;
  event: string;
  inApp: boolean;
  email: boolean;
  sms: boolean;
}

export interface ReminderSettings {
  today: boolean;
  approval: boolean;
  stock: boolean;
  expense: boolean;
  receivable: boolean;
}

export interface NotificationSettings {
  channels: {
    inApp: boolean;
    email: boolean;
    sms: boolean;
  };
  preferences: NotificationPreferenceRow[];
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  /** Which reminders the "Hatırlatmalar" row on Ana Sayfa shows. */
  reminders: ReminderSettings;
}

export interface AppointmentTypeItem {
  id: string;
  name: string;
  duration: number;
  color: string;
}

export interface AppointmentSettings {
  defaultDuration: string;
  dayStart: string;
  calendarInterval: string;
  dayEnd: string;
  calendarView: string;
  /** Refuses a second appointment for the same dentist at an overlapping time. */
  preventOverlapping: boolean;
  /** Daily e-mail to patients with an appointment tomorrow (needs a patient e-mail address). */
  emailReminderEnabled: boolean;
  /** Daily SMS to the same patients (needs the clinic's own SMS account, see sms_accounts). */
  smsReminderEnabled: boolean;
  /** Sends the health form link the day before the visit to patients without an anamnesis. */
  healthFormSmsEnabled: boolean;
  /** Patients can ask for an appointment on the clinic's public page (/randevu-al/<slug>). */
  onlineBookingEnabled: boolean;
  reminderTemplate: string;
  appointmentTypes: AppointmentTypeItem[];
}

export interface BillingSettings {
  defaultVat: string;
  paymentMethods: {
    cash: boolean;
    card: boolean;
    bankTransfer: boolean;
  };
  /** Writes a lab job's fee as an unpaid expense when the job is completed; off: the lab's invoice is entered by hand. */
  labFeeAsExpense: boolean;
}

export interface TreatmentPriceItem {
  id: string;
  name: string;
  category: string;
  tariffId: string;
  price: number;
  currency: string;
  vat: number;
}

export interface TariffItem {
  id: string;
  name: string;
  badge: "Varsayılan" | "Aktif" | "Pasif";
}

export interface AiSupportSettings {
  xrayAnalysis: boolean;
  noteSummarization: boolean;
  questionUnderstanding: boolean;
  appointmentSuggestions: boolean;
  patientInfoText: boolean;
  imageTypes: {
    panoramic: boolean;
    bitewing: boolean;
    periapical: boolean;
    cephalometric: boolean;
    cbct: boolean;
    intraoral: boolean;
  };
}

/** Minutes without activity before a browser signs out. One value for the whole clinic. */
export const IDLE_MINUTES = [15, 30, 60, 240] as const;

export interface IdleLogoutSettings {
  minutes: (typeof IDLE_MINUTES)[number];
}

/** What the clinic itself opens to a role, on top of the fixed role permissions. */
export interface AccessSettings {
  /** Hekim role sees Raporlar. */
  dentistReports: boolean;
  /** Sekreter role adds photos of signed consent forms, without seeing them or the form itself. */
  secretaryConsentPhotos: boolean;
}

/** How the dentists' share (hakediş) is worked out. Rates are in dentist_rates, which only managers read. */
export interface EarningsSettings {
  /** The Hakediş page is in use. Off by default: many clinics pay their dentists a salary. */
  enabled: boolean;
  basis: EarningsBasis;
  /** Take KDV off before applying the rate. */
  deductVat: boolean;
  /** Take the fees of the dentist's finished lab jobs off as well. */
  deductLab: boolean;
}

export interface AllClinicSettings {
  access: AccessSettings;
  clinic: ClinicInfoSettings;
  notifications: NotificationSettings;
  appointments: AppointmentSettings;
  billing: BillingSettings;
  earnings: EarningsSettings;
  ai: AiSupportSettings;
  idleLogout: IdleLogoutSettings;
  /** The clinic's own guides on Hasta Eğitimi, next to the built-in ones. */
  guides: EducationGuide[];
  /** The clinic's own checklists on Dr.DENTES, next to the built-in ones. */
  protocols: AssistantProtocol[];
  /** The clinic's own medicines on Reçete, next to the built-in ones. */
  medicines: Medicine[];
}

export const DEFAULT_SETTINGS: AllClinicSettings = {
  access: { dentistReports: false, secretaryConsentPhotos: false },
  clinic: {
    logoUrl: null,
    // Always replaced by the clinic record's name (src/lib/server/settings.ts).
    clinicName: "Klinik",
    // Empty until the clinic writes its own: these are printed on documents and sent to patients.
    phone: "",
    authorizedPerson: "",
    email: "",
    taxOffice: "",
    website: "",
    taxNumber: "",
    cityDistrict: "",
    address: "",
    workingHours: [
      { day: "Pazartesi", enabled: true, start: "09:00", end: "18:00" },
      { day: "Salı", enabled: true, start: "09:00", end: "18:00" },
      { day: "Çarşamba", enabled: true, start: "09:00", end: "18:00" },
      { day: "Perşembe", enabled: true, start: "09:00", end: "18:00" },
      { day: "Cuma", enabled: true, start: "09:00", end: "18:00" },
      { day: "Cumartesi", enabled: true, start: "10:00", end: "14:00" },
      { day: "Pazar", enabled: false, start: "09:00", end: "18:00" },
    ],
    lunchStart: "12:30",
    lunchEnd: "13:30",
  },
  notifications: {
    channels: {
      inApp: true,
      email: true,
      sms: false,
    },
    preferences: [
      { id: "n1", event: "Yeni online randevu talebi", inApp: true, email: true, sms: false },
      { id: "n2", event: "Randevu oluşturma, iptal veya değişikliği", inApp: true, email: false, sms: false },
      { id: "n3", event: "Ödeme alındı", inApp: true, email: false, sms: false },
      { id: "n4", event: "Vadesi geçen ödeme", inApp: true, email: true, sms: false },
      { id: "n5", event: "Kritik stok uyarısı", inApp: true, email: true, sms: false },
      { id: "n6", event: "Yeni görüntü / röntgen yüklendi", inApp: true, email: false, sms: false },
      { id: "n7", event: "Günlük randevu özeti (09:00)", inApp: false, email: true, sms: false },
    ],
    quietHoursEnabled: true,
    quietStart: "22:00",
    quietEnd: "08:00",
    reminders: { today: true, approval: true, stock: true, expense: true, receivable: true },
  },
  appointments: {
    defaultDuration: "30 dakika",
    dayStart: "09:00",
    calendarInterval: "30 dakika",
    dayEnd: "18:00",
    calendarView: "Hafta",
    preventOverlapping: true,
    emailReminderEnabled: false,
    smsReminderEnabled: false,
    healthFormSmsEnabled: false,
    onlineBookingEnabled: false,
    reminderTemplate:
      "Sayın {hasta_adi}, {tarih} {saat} tarihli {hekim} ile randevunuzu hatırlatırız.",
    appointmentTypes: [
      { id: "at1", name: "Kontrol", duration: 30, color: "#3F8F55" },
      { id: "at2", name: "Dolgu", duration: 60, color: "#4A78B5" },
      { id: "at3", name: "Kanal Tedavisi", duration: 90, color: "#8B5CF6" },
      { id: "at4", name: "Diş Çekimi", duration: 30, color: "#D97706" },
      { id: "at5", name: "İmplant", duration: 60, color: "#B3261E" },
    ],
  },
  billing: {
    defaultVat: "%10",
    paymentMethods: {
      cash: true,
      card: true,
      bankTransfer: true,
    },
    labFeeAsExpense: false,
  },
  earnings: { enabled: false, basis: "collected", deductVat: true, deductLab: true },
  ai: {
    xrayAnalysis: true,
    noteSummarization: true,
    questionUnderstanding: true,
    appointmentSuggestions: true,
    patientInfoText: true,
    imageTypes: {
      panoramic: true,
      bitewing: true,
      periapical: true,
      cephalometric: false,
      cbct: true,
      intraoral: false,
    },
  },
  idleLogout: { minutes: 30 },
  guides: [],
  protocols: [],
  medicines: [],
};
