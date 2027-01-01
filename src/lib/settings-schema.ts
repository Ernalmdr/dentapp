import { z } from "zod";
import { PROTOCOL_CATEGORIES, PROTOCOL_ROLES, type AssistantProtocol } from "./assistant-protocols";
import { EARNINGS_BASES } from "./earnings";
import { GUIDE_CATEGORIES, type EducationGuide } from "./education-guides";
import { MEDICINE_CATEGORIES, type Medicine } from "./medicines";
import { IDLE_MINUTES } from "./settings-types";
import type {
  AccessSettings,
  AiSupportSettings,
  AllClinicSettings,
  AppointmentSettings,
  BillingSettings,
  ClinicInfoSettings,
  EarningsSettings,
  IdleLogoutSettings,
  NotificationSettings,
} from "./settings-types";

/**
 * Validation for the clinic-wide settings tabs stored in clinic_settings (one JSON row per tab).
 * Each schema is checked against its TypeScript interface, so the two cannot drift apart.
 */

const str = (max = 200) => z.string().max(max);
const time = z.string().regex(/^\d{2}:\d{2}$/);

const access = z.object({ dentistReports: z.boolean(), secretaryConsentPhotos: z.boolean() }) satisfies z.ZodType<AccessSettings>;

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
  preventOverlapping: z.boolean(),
  emailReminderEnabled: z.boolean(),
  smsReminderEnabled: z.boolean(),
  healthFormSmsEnabled: z.boolean(),
  onlineBookingEnabled: z.boolean(),
  reminderTemplate: str(1000),
  appointmentTypes: z.array(z.object({ id: str(50), name: str(), duration: z.number().int().min(5).max(480), color: str(30) })).max(50),
}) satisfies z.ZodType<AppointmentSettings>;

const billing = z.object({
  defaultVat: str(50),
  paymentMethods: z.object({ cash: z.boolean(), card: z.boolean(), bankTransfer: z.boolean() }),
  labFeeAsExpense: z.boolean(),
}) satisfies z.ZodType<BillingSettings>;

const earnings = z.object({ enabled: z.boolean(), basis: z.enum(EARNINGS_BASES), deductVat: z.boolean(), deductLab: z.boolean() }) satisfies z.ZodType<EarningsSettings>;

const ai = z.object({
  xrayAnalysis: z.boolean(),
  noteSummarization: z.boolean(),
  questionUnderstanding: z.boolean(),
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
}) satisfies z.ZodType<AiSupportSettings>;

const idleLogout = z.object({ minutes: z.literal(IDLE_MINUTES) }) satisfies z.ZodType<IdleLogoutSettings>;

export const medicineSchema = z.object({
  name: z.string().trim().min(1).max(200),
  category: z.enum(MEDICINE_CATEGORIES),
  usage: str(200).optional(),
  description: str(200).optional(),
}) satisfies z.ZodType<Medicine>;

const medicines = z.array(medicineSchema).max(500);

const line = z.string().trim().min(1).max(500);

const guides = z
  .array(
    z.object({
      id: str(50),
      title: z.string().trim().min(1).max(200),
      category: z.enum(GUIDE_CATEGORIES),
      targetAudience: str(),
      summary: z.string().trim().min(1).max(1000),
      importantRules: z.array(line).max(20),
      steps: z.array(z.object({ title: str(), desc: str(1000) })).max(20),
      warningNote: str(500).optional(),
    }),
  )
  .max(100) satisfies z.ZodType<EducationGuide[]>;

const protocols = z
  .array(
    z.object({
      id: str(50),
      title: z.string().trim().min(1).max(200),
      category: z.enum(PROTOCOL_CATEGORIES),
      role: z.enum(PROTOCOL_ROLES),
      estimatedTime: str(30),
      description: z.string().trim().min(1).max(1000),
      checklist: z.array(z.object({ id: str(50), text: line })).min(1).max(50),
      sterileInstruments: z.array(line).max(50),
      safetyWarnings: z.array(line).max(20),
    }),
  )
  .max(100) satisfies z.ZodType<AssistantProtocol[]>;

export const CLINIC_SETTINGS_SCHEMAS = { access, clinic, notifications, appointments, billing, earnings, ai, idleLogout, guides, protocols, medicines };

/** Blank, or an address that mail can be sent to; it is printed on every document. */
const clinicEmail = z.string().trim().max(200).pipe(z.union([z.literal(""), z.email()]));
export const isClinicEmail = (email: string) => clinicEmail.safeParse(email).success;

/**
 * What a save must meet. Stricter than the schemas above on purpose: those also read stored
 * tabs, where one bad value would replace the clinic's whole tab with the defaults.
 */
export const CLINIC_SETTINGS_INPUT = { ...CLINIC_SETTINGS_SCHEMAS, clinic: clinic.extend({ email: clinicEmail }) };

export type ClinicSettingsKey = keyof typeof CLINIC_SETTINGS_SCHEMAS;
export type ClinicSettings = Pick<AllClinicSettings, ClinicSettingsKey>;

export const CLINIC_SETTINGS_KEYS = Object.keys(CLINIC_SETTINGS_SCHEMAS) as ClinicSettingsKey[];

export function isClinicSettingsKey(key: string): key is ClinicSettingsKey {
  return key in CLINIC_SETTINGS_SCHEMAS;
}
