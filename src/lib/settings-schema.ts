import { z } from "zod";
import { IDLE_MINUTES } from "./settings-types";
import type {
  AccessSettings,
  AiSupportSettings,
  AllClinicSettings,
  AppointmentSettings,
  BackupSettings,
  BillingSettings,
  ClinicInfoSettings,
  IdleLogoutSettings,
  IntegrationItem,
  NotificationSettings,
} from "./settings-types";

/**
 * Validation for the clinic-wide settings tabs stored in clinic_settings (one JSON row per tab).
 * Each schema is checked against its TypeScript interface, so the two cannot drift apart.
 */

const str = (max = 200) => z.string().max(max);
const time = z.string().regex(/^\d{2}:\d{2}$/);

const access = z.object({ dentistReports: z.boolean() }) satisfies z.ZodType<AccessSettings>;

const clinic = z.object({
  logoUrl: z.string().max(500_000).nullable(), // data URL of the uploaded logo
  clinicName: z.string().trim().min(1).max(200),
  phone: str(),
  authorizedPerson: str(),
  email: str(),
  taxOffice: str(),
  website: str(),
  taxNumber: str(20),
  cityDistrict: str(),
  address: str(500),
  workingHours: z.array(z.object({ day: str(20), enabled: z.boolean(), start: time, end: time })).max(7),
  lunchStart: time,
  lunchEnd: time,
}) satisfies z.ZodType<ClinicInfoSettings>;

const notifications = z.object({
  channels: z.object({ inApp: z.boolean(), email: z.boolean(), sms: z.boolean() }),
  preferences: z
    .array(z.object({ id: str(50), event: str(), inApp: z.boolean(), email: z.boolean(), sms: z.boolean() }))
    .max(50),
  quietHoursEnabled: z.boolean(),
  quietStart: time,
  quietEnd: time,
  reminders: z.object({ today: z.boolean(), approval: z.boolean(), stock: z.boolean(), expense: z.boolean(), receivable: z.boolean() }),
}) satisfies z.ZodType<NotificationSettings>;

const appointments = z.object({
  defaultDuration: str(20),
  dayStart: str(20),
  calendarInterval: str(20),
  dayEnd: str(20),
  calendarView: str(20),
  defaultUnit: str(50),
  preventOverlapping: z.boolean(),
  onlineBooking: z.boolean(),
  smsReminderEnabled: z.boolean(),
  emailReminderEnabled: z.boolean(),
  reminderTiming: str(50),
  reminderTemplate: str(1000),
  appointmentTypes: z.array(z.object({ id: str(50), name: str(), duration: z.number().int().min(5).max(480), color: str(30) })).max(50),
}) satisfies z.ZodType<AppointmentSettings>;

const billing = z.object({
  invoiceType: str(50),
  defaultVat: str(50),
  invoiceSeries: str(20),
  withholdingTax: str(50),
  nextNumber: str(20),
  defaultCurrency: str(50),
  useEInvoice: z.boolean(),
  sendInvoiceByEmail: z.boolean(),
  paymentMethods: z.object({ cash: z.boolean(), card: z.boolean(), bankTransfer: z.boolean(), installment: z.boolean() }),
  currencies: z.object({ TRY: z.boolean(), EUR: z.boolean(), USD: z.boolean(), GBP: z.boolean() }),
}) satisfies z.ZodType<BillingSettings>;

const ai = z.object({
  xrayAnalysis: z.boolean(),
  noteSummarization: z.boolean(),
  appointmentSuggestions: z.boolean(),
  patientInfoText: z.boolean(),
  imageTypes: z.object({
    panoramic: z.boolean(),
    bitewing: z.boolean(),
    periapical: z.boolean(),
    cephalometric: z.boolean(),
    cbct: z.boolean(),
    intraoral: z.boolean(),
  }),
  anonymizePatientData: z.boolean(),
  requireDoctorApproval: z.boolean(),
}) satisfies z.ZodType<AiSupportSettings>;

const backup = z.object({
  autoBackupEnabled: z.boolean(),
  frequency: str(30),
  time: str(10),
  retention: str(30),
  lastBackupAt: str(50),
  exportModules: z.object({
    patients: z.boolean(),
    appointments: z.boolean(),
    treatments: z.boolean(),
    billing: z.boolean(),
    stock: z.boolean(),
    documents: z.boolean(),
  }),
  exportFormat: str(20),
}) satisfies z.ZodType<BackupSettings>;

const integrations = z
  .array(z.object({ id: str(50), name: str(), description: str(500), connected: z.boolean(), configSummary: str(500).optional() }))
  .max(50) satisfies z.ZodType<IntegrationItem[]>;

const idleLogout = z.object({ minutes: z.literal(IDLE_MINUTES) }) satisfies z.ZodType<IdleLogoutSettings>;

export const CLINIC_SETTINGS_SCHEMAS = { access, clinic, notifications, appointments, billing, ai, idleLogout, backup, integrations };

export type ClinicSettingsKey = keyof typeof CLINIC_SETTINGS_SCHEMAS;
export type ClinicSettings = Pick<AllClinicSettings, ClinicSettingsKey>;

export const CLINIC_SETTINGS_KEYS = Object.keys(CLINIC_SETTINGS_SCHEMAS) as ClinicSettingsKey[];

export function isClinicSettingsKey(key: string): key is ClinicSettingsKey {
  return key in CLINIC_SETTINGS_SCHEMAS;
}
