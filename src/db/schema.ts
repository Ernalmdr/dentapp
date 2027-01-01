import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  boolean,
  uuid,
  date,
  integer,
  index,
  uniqueIndex,
  primaryKey,
  numeric,
  jsonb,
  bigint,
  real,
  check,
} from "drizzle-orm/pg-core";
import type { AnamnesisAnswers, SectionKey } from "../lib/anamnesis";
import type { HealthFormAnswers } from "../lib/health-form";
import type { UnitConversion } from "../lib/stock";
import type { ToothSurface } from "../lib/teeth";
import type { PrescriptionLine } from "../lib/prescription";
import { APPOINTMENT_STATUSES } from "../lib/appointment-status";
import { CONSENT_STATUSES, CONTRACT_STATUSES } from "../lib/documents";

// ============================================================
// Auth tables (shape required by Better Auth)
// ============================================================

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  // DentaSphere profile fields (exposed via Better Auth additionalFields)
  // Role and clinic name live on member / organization (a user can work in several clinics).
  title: text("title").notNull().default("Diş Hekimi"),
  specialty: text("specialty"),
  phone: text("phone"),
  // Printed under the dentist's signature (reçete, istirahat raporu, klinik kartı).
  diplomaNo: text("diploma_no"),
  registrationNo: text("registration_no"),
  // Clinic name typed at sign-up; the clinic is opened once the e-mail is verified, then this is cleared.
  pendingClinicName: text("pending_clinic_name"),
  // Better Auth twoFactor plugin; required for every account except the shared demo.
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    activeOrganizationId: text("active_organization_id"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Authenticator app secret and hashed backup codes (Better Auth twoFactor plugin).
export const twoFactor = pgTable(
  "two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    verified: boolean("verified").notNull().default(true),
    failedVerificationCount: integer("failed_verification_count").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
  },
  (t) => [index("two_factor_user_id_idx").on(t.userId), index("two_factor_secret_idx").on(t.secret)],
);

// Login attempt counters, so the limit holds across serverless instances
// (Better Auth's default in-memory store counts per instance).
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// ============================================================
// Clinics, staff and invitations (shape required by the Better Auth
// organization plugin; an "organization" is a clinic)
// ============================================================

export const organization = pgTable("organization", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logo: text("logo"),
  metadata: text("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const member = pgTable(
  "member",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("hekim"),
    // Whether the member treats patients (listed as "Hekim"). Null: decided by role (see isDentistMember).
    isDentist: boolean("is_dentist"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("member_org_user_idx").on(t.organizationId, t.userId), index("member_user_id_idx").on(t.userId)],
);

export const invitation = pgTable(
  "invitation",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role"),
    status: text("status").notNull().default("pending"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    inviterId: text("inviter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("invitation_org_idx").on(t.organizationId), index("invitation_email_idx").on(t.email)],
);

/** Every clinic-owned table carries this column; services always filter by it. */
const clinicId = () =>
  text("clinic_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" });

// ============================================================
// Clinic data
// ============================================================

export const genderEnum = pgEnum("gender", ["Erkek", "Kadın"]);
export const patientStatusEnum = pgEnum("patient_status", [
  "Aktif Tedavi",
  "Takip",
  "Tamamlandı",
  "Arşiv",
]);
export const appointmentStatusEnum = pgEnum("appointment_status", APPOINTMENT_STATUSES);

export const patients = pgTable(
  "patients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    hsNo: text("hs_no").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    // Gender, birth date and both numbers can be missing on patients imported from another program.
    gender: genderEnum("gender"),
    birthDate: date("birth_date"),
    // One of the two is asked for on the form; a patient without a T.C. number has a passport or other foreign document.
    tcNo: text("tc_no"),
    passportNo: text("passport_no"),
    // Empty when an imported patient has none.
    phone: text("phone").notNull(),
    email: text("email"),
    avatar: text("avatar"),
    status: patientStatusEnum("status").notNull().default("Aktif Tedavi"),
    lastTreatment: text("last_treatment"),
    dentist: text("dentist"),
    bloodGroup: text("blood_group"),
    profession: text("profession"),
    address: text("address"),
    city: text("city"),
    district: text("district"),
    country: text("country"),
    postalCode: text("postal_code"),
    nationality: text("nationality"),
    secondPhone: text("second_phone"),
    landline: text("landline"),
    institution: text("institution"),
    family: text("family"),
    patientGroup: text("patient_group"),
    relativeName: text("relative_name"),
    relativePhone: text("relative_phone"),
    referredBy: text("referred_by"),
    controlPeriod: text("control_period"),
    // Tariff and currency are kept by name as notes on the card; prices still come from the treatment itself.
    tariff: text("tariff"),
    currency: text("currency"),
    specialCode1: text("special_code_1"),
    specialCode2: text("special_code_2"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("patients_clinic_hs_no_idx").on(t.clinicId, t.hsNo),
    uniqueIndex("patients_clinic_tc_no_idx").on(t.clinicId, t.tcNo),
    uniqueIndex("patients_clinic_passport_no_idx").on(t.clinicId, t.passportNo),
    index("patients_clinic_last_name_idx").on(t.clinicId, t.lastName),
  ],
);

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    // Optional link to a patient record; the calendar also allows walk-in names.
    patientId: uuid("patient_id").references(() => patients.id, { onDelete: "set null" }),
    patientName: text("patient_name").notNull(),
    phone: text("phone"),
    // The treating member; `dentist` keeps their name as shown (and older free-text names).
    dentistId: text("dentist_id").references(() => user.id, { onDelete: "set null" }),
    dentist: text("dentist").notNull(),
    treatment: text("treatment").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(45),
    status: appointmentStatusEnum("status").notNull().default("Bekliyor"),
    notes: text("notes"),
    // Set when the e-mail reminder went out, so a re-run never sends it twice.
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    // The same for the SMS reminder: a patient can get both.
    smsReminderSentAt: timestamp("sms_reminder_sent_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("appointments_clinic_starts_at_idx").on(t.clinicId, t.startsAt),
    index("appointments_patient_id_idx").on(t.patientId),
    index("appointments_clinic_dentist_idx").on(t.clinicId, t.dentistId, t.startsAt),
  ],
);

// Appointments patients ask for on the clinic's public booking page. A row only waits for the clinic:
// approving it creates the appointment and deletes it, declining it deletes it, and the daily cron drops past ones.
export const appointmentRequests = pgTable(
  "appointment_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientName: text("patient_name").notNull(),
    /** "5XXXXXXXXX"; typed by the visitor, not verified. */
    phone: text("phone").notNull(),
    dentistId: text("dentist_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    treatment: text("treatment").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("appointment_requests_clinic_starts_at_idx").on(t.clinicId, t.startsAt)],
);

export type PatientRow = typeof patients.$inferSelect;
export type NewPatientRow = typeof patients.$inferInsert;
export type AppointmentRow = typeof appointments.$inferSelect;
export type NewAppointmentRow = typeof appointments.$inferInsert;

// Treatment catalog (Tedaviler). Prices are kuruş integers. price_kurus is the
// list price; a tariff can override it per treatment (treatment_prices).
export const treatments = pgTable(
  "treatments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    tdbCode: text("tdb_code").notNull(),
    priceKurus: integer("price_kurus").notNull(),
    currency: text("currency").notNull().default("TRY"),
    vatPercent: integer("vat_percent").notNull().default(10),
    durationMinutes: integer("duration_minutes").notNull().default(30),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("treatments_clinic_category_idx").on(t.clinicId, t.category)],
);

export type TreatmentRow = typeof treatments.$inferSelect;

export const tariffStatusEnum = pgEnum("tariff_status", ["Aktif", "Pasif"]);

// Price lists (anlaşmalı kurum, sigorta...). A treatment without an override
// in a tariff falls back to its list price.
export const tariffs = pgTable(
  "tariffs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    name: text("name").notNull(),
    status: tariffStatusEnum("status").notNull().default("Aktif"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("tariffs_clinic_name_idx").on(t.clinicId, t.name)],
);

export const treatmentPrices = pgTable(
  "treatment_prices",
  {
    tariffId: uuid("tariff_id")
      .notNull()
      .references(() => tariffs.id, { onDelete: "cascade" }),
    treatmentId: uuid("treatment_id")
      .notNull()
      .references(() => treatments.id, { onDelete: "cascade" }),
    priceKurus: integer("price_kurus").notNull(),
  },
  (t) => [primaryKey({ columns: [t.tariffId, t.treatmentId] })],
);

export type TariffRow = typeof tariffs.$inferSelect;

// ============================================================
// Patient account: treatments, payments, invoices
// ============================================================

export const patientTreatmentStatusEnum = pgEnum("patient_treatment_status", [
  "Planlandı",
  "Onaylandı",
  "Devam Ediyor",
  "Tamamlandı",
  "İptal",
]);

// A treatment planned or done for a patient. Name and price are snapshots so
// later catalog changes do not rewrite history.
export const patientTreatments = pgTable(
  "patient_treatments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    treatmentId: uuid("treatment_id").references(() => treatments.id, { onDelete: "set null" }),
    tariffId: uuid("tariff_id").references(() => tariffs.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    toothNo: integer("tooth_no"),
    // Tooth surfaces of a filling (M, D, O, B, L); null when not recorded.
    surfaces: text("surfaces").array().$type<ToothSurface[]>(),
    priceKurus: integer("price_kurus").notNull(),
    vatPercent: integer("vat_percent").notNull().default(10),
    status: patientTreatmentStatusEnum("status").notNull().default("Planlandı"),
    dentistId: text("dentist_id").references(() => user.id, { onDelete: "set null" }),
    notes: text("notes"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("patient_treatments_patient_idx").on(t.clinicId, t.patientId)],
);

export const paymentMethodEnum = pgEnum("payment_method", ["Nakit", "Kredi Kartı", "Havale/EFT"]);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    // Receipt number (TM-2026-0001, or IM-2026-0001 for a refund). Nullable: the previous app version may still insert rows while a deploy runs.
    number: text("number"),
    // Negative for money given back to the patient (İade), so every sum is already net.
    amountKurus: integer("amount_kurus").notNull(),
    method: paymentMethodEnum("method").notNull(),
    dentistId: text("dentist_id").references(() => user.id, { onDelete: "set null" }),
    paidAt: date("paid_at").notNull(),
    notes: text("notes"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("payments_patient_idx").on(t.clinicId, t.patientId),
    uniqueIndex("payments_clinic_number_idx").on(t.clinicId, t.number),
  ],
);

// A dentist's share (hakediş) in percent from a month on. A new rate is a new row, so past months keep theirs.
export const dentistRates = pgTable(
  "dentist_rates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    dentistId: text("dentist_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    percent: numeric("percent", { precision: 5, scale: 2, mode: "number" }).notNull(),
    validFrom: date("valid_from").notNull(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("dentist_rates_clinic_dentist_idx").on(t.clinicId, t.dentistId, t.validFrom)],
);

// Payment plan (taksit planı) of a patient, made by hand or from a contract. One active plan per
// patient. Installments are fixed when the plan is made; payments made from start_date on are
// spread over them oldest due first (src/lib/payment-plan.ts), so paid/overdue is not stored.
export const paymentPlanStatusEnum = pgEnum("payment_plan_status", ["Aktif", "İptal"]);
export const paymentPlans = pgTable(
  "payment_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    contractId: uuid("contract_id").references(() => contracts.id, { onDelete: "set null" }),
    totalKurus: integer("total_kurus").notNull(),
    downPaymentKurus: integer("down_payment_kurus").notNull().default(0),
    installmentCount: integer("installment_count").notNull(),
    startDate: date("start_date").notNull(),
    status: paymentPlanStatusEnum("status").notNull().default("Aktif"),
    notes: text("notes"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (t) => [
    index("payment_plans_patient_idx").on(t.clinicId, t.patientId),
    uniqueIndex("payment_plans_one_active_idx").on(t.patientId).where(sql`status = 'Aktif'`),
  ],
);

export const paymentPlanInstallments = pgTable(
  "payment_plan_installments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => paymentPlans.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    dueDate: date("due_date").notNull(),
    amountKurus: integer("amount_kurus").notNull(),
  },
  (t) => [uniqueIndex("payment_plan_installments_plan_seq_idx").on(t.planId, t.seq), index("payment_plan_installments_due_idx").on(t.clinicId, t.dueDate)],
);

// Patient-level discount on the account (Hesap > İndirim).
export const patientAccounts = pgTable("patient_accounts", {
  patientId: uuid("patient_id")
    .primaryKey()
    .references(() => patients.id, { onDelete: "cascade" }),
  discountKurus: integer("discount_kurus").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const invoiceStatusEnum = pgEnum("invoice_status", ["Kesildi", "İptal"]);

// In-clinic invoices numbered FT-<year>-<0001> per clinic. An e-Fatura/e-Arşiv
// integration can later add its own reference columns here.
export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "restrict" }),
    number: text("number").notNull(),
    status: invoiceStatusEnum("status").notNull().default("Kesildi"),
    issuedAt: date("issued_at").notNull(),
    totalKurus: integer("total_kurus").notNull(),
    // Buyer details as printed on the invoice (snapshot, editable per invoice).
    // Written until December 2026; no longer asked for or shown, because nothing was ever sent as an e-Fatura.
    invoiceType: text("invoice_type"),
    buyerName: text("buyer_name").notNull(),
    buyerAddress: text("buyer_address"),
    buyerCity: text("buyer_city"),
    buyerDistrict: text("buyer_district"),
    buyerCountry: text("buyer_country"),
    buyerTaxOffice: text("buyer_tax_office"),
    buyerTaxNo: text("buyer_tax_no"),
    buyerEmail: text("buyer_email"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("invoices_clinic_number_idx").on(t.clinicId, t.number),
    index("invoices_patient_idx").on(t.clinicId, t.patientId),
  ],
);

export const invoiceItems = pgTable(
  "invoice_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    patientTreatmentId: uuid("patient_treatment_id").references(() => patientTreatments.id, { onDelete: "set null" }),
    description: text("description").notNull(),
    toothNo: integer("tooth_no"),
    // Gross (KDV dahil) price before discount; see src/lib/invoice-math.ts.
    grossKurus: integer("gross_kurus").notNull(),
    discountPercent: integer("discount_percent").notNull().default(0),
    discountKurus: integer("discount_kurus").notNull(),
    withholdingPercent: integer("withholding_percent").notNull().default(0),
    withholdingKurus: integer("withholding_kurus").notNull(),
    netKurus: integer("net_kurus").notNull(),
    vatPercent: integer("vat_percent").notNull(),
    vatKurus: integer("vat_kurus").notNull(),
    totalKurus: integer("total_kurus").notNull(),
  },
  (t) => [index("invoice_items_invoice_idx").on(t.invoiceId), index("invoice_items_treatment_idx").on(t.patientTreatmentId)],
);

// Gap-free document numbers (FT-2026-0001, RX-2026-0001): one row per clinic, prefix and year, bumped atomically.
export const documentCounters = pgTable(
  "document_counters",
  {
    clinicId: clinicId(),
    // Number prefix: FT (fatura), RX (reçete)...
    prefix: text("prefix").notNull(),
    year: integer("year").notNull(),
    last: integer("last").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.clinicId, t.prefix, t.year] })],
);

// Firms the clinic buys from (Finans > Gider Kartı, later Stok tedarikçisi).
export const suppliers = pgTable(
  "suppliers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    name: text("name").notNull(),
    taxOffice: text("tax_office"),
    taxNumber: text("tax_number"),
    contactPerson: text("contact_person"),
    phone: text("phone"),
    landlinePhone: text("landline_phone"),
    email: text("email"),
    country: text("country"),
    city: text("city"),
    district: text("district"),
    postalCode: text("postal_code"),
    address: text("address"),
    workingConditions: text("working_conditions"),
    salesRep: text("sales_rep"),
    salesRepPhone: text("sales_rep_phone"),
    salesRepEmail: text("sales_rep_email"),
    technician: text("technician"),
    technicianPhone: text("technician_phone"),
    technicianEmail: text("technician_email"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("suppliers_clinic_name_idx").on(t.clinicId, t.name)],
);

export const expenseStatusEnum = pgEnum("expense_status", ["Ödendi", "Bekliyor", "Taksitli", "İptal"]);

// Clinic expenses (Gider Kartı). Amounts are KDV dahil, like treatment prices.
export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id), // no action: a firm with expenses cannot be deleted, a clinic still can
    category: text("category").notNull(),
    invoiceNo: text("invoice_no"),
    expenseDate: date("expense_date").notNull(),
    amountKurus: integer("amount_kurus").notNull(),
    vatPercent: integer("vat_percent").notNull().default(20),
    accountType: text("account_type"),
    currency: text("currency").notNull().default("TRY"),
    method: paymentMethodEnum("method").notNull(),
    status: expenseStatusEnum("status").notNull().default("Ödendi"),
    notes: text("notes"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("expenses_clinic_date_idx").on(t.clinicId, t.expenseDate)],
);

// Stok kartı. quantity is a cache of the movements below, updated in the same transaction.
export const stockItems = pgTable(
  "stock_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    barcode: text("barcode"),
    brand: text("brand"),
    trackingType: text("tracking_type").notNull().default("Normal"),
    itemType: text("item_type").notNull().default("Sarf Malzeme"),
    consumptionType: text("consumption_type").notNull().default("Normal"),
    quantity: numeric("quantity", { precision: 12, scale: 2, mode: "number" }).notNull().default(0),
    unit: text("unit").notNull(),
    minThreshold: numeric("min_threshold", { precision: 12, scale: 2, mode: "number" }).notNull().default(0),
    purchasePriceKurus: integer("purchase_price_kurus").notNull().default(0),
    vatPercent: integer("vat_percent").notNull().default(10),
    currency: text("currency").notNull().default("TRY"),
    usageUnit: text("usage_unit"),
    usagePriceKurus: integer("usage_price_kurus"),
    supplierId: uuid("supplier_id").references(() => suppliers.id, { onDelete: "set null" }),
    shelfLocation: text("shelf_location"),
    expiryDate: date("expiry_date"),
    altBarcode: text("alt_barcode"),
    lotNo: text("lot_no"),
    notes: text("notes"),
    unitConversions: jsonb("unit_conversions").$type<UnitConversion[]>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("stock_items_clinic_idx").on(t.clinicId), uniqueIndex("stock_items_clinic_barcode_idx").on(t.clinicId, t.barcode)],
);

export const stockMovementTypeEnum = pgEnum("stock_movement_type", ["Giriş", "Çıkış", "Düzeltme"]);

// Every change to a stock item's quantity, for history and audit.
export const stockMovements = pgTable(
  "stock_movements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => stockItems.id, { onDelete: "cascade" }),
    type: stockMovementTypeEnum("type").notNull(),
    delta: numeric("delta", { precision: 12, scale: 2, mode: "number" }).notNull(),
    quantityAfter: numeric("quantity_after", { precision: 12, scale: 2, mode: "number" }).notNull(),
    note: text("note"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("stock_movements_item_idx").on(t.itemId, t.createdAt)],
);

// Work made by an outside dental lab for a patient (kron, köprü, protez...). The lab is one of the clinic's firms.
// The fee becomes an expense only if the clinic chose so (BillingSettings.labFeeAsExpense).
export const labJobs = pgTable(
  "lab_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id), // no action, like expenses
    dentistId: text("dentist_id").references(() => user.id, { onDelete: "set null" }),
    description: text("description").notNull(),
    feeKurus: integer("fee_kurus"),
    /** The expense written for the fee when the job was completed. */
    expenseId: uuid("expense_id").references(() => expenses.id, { onDelete: "set null" }),
    notes: text("notes"),
    /** The day the finished work was fitted; null while the job is open. */
    completedOn: date("completed_on"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("lab_jobs_clinic_idx").on(t.clinicId, t.completedOn), index("lab_jobs_patient_idx").on(t.clinicId, t.patientId)],
);

// Each trip of a job to the lab (altyapı provası, dentin provası, bitim...). At most one is out at a time.
export const labShipments = pgTable(
  "lab_shipments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => labJobs.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    stage: text("stage").notNull(),
    sentOn: date("sent_on").notNull(),
    dueOn: date("due_on").notNull(),
    receivedOn: date("received_on"),
  },
  (t) => [
    uniqueIndex("lab_shipments_job_seq_idx").on(t.jobId, t.seq),
    uniqueIndex("lab_shipments_one_out_idx").on(t.jobId).where(sql`received_on is null`),
  ],
);

// Clinic-wide settings, one JSON row per Ayarlar tab (validated by src/lib/settings-schema.ts).
export const clinicSettings = pgTable(
  "clinic_settings",
  {
    clinicId: clinicId(),
    key: text("key").notNull(),
    value: jsonb("value").notNull(),
    updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.clinicId, t.key] })],
);

// The clinic's own Netgsm account for SMS reminders. Kept out of clinic_settings, which every member
// can read and the clinic export includes.
export const smsAccounts = pgTable("sms_accounts", {
  clinicId: clinicId().primaryKey(),
  username: text("username").notNull(),
  /** Encrypted, see src/lib/server/secret-box.ts. */
  passwordEncrypted: text("password_encrypted").notNull(),
  /** The approved sender name ("başlık") patients see. */
  header: text("header").notNull(),
  // Outcome of the last run that had something to send.
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  lastSentCount: integer("last_sent_count").notNull().default(0),
  lastError: text("last_error"),
  connectedBy: text("connected_by").references(() => user.id, { onDelete: "set null" }),
  connectedAt: timestamp("connected_at", { withTimezone: true }).notNull().defaultNow(),
});

// Free-text clinical notes on a patient (Not & Görüntü).
export const patientNotes = pgTable(
  "patient_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("patient_notes_patient_idx").on(t.clinicId, t.patientId, t.createdAt)],
);

// Examination findings per tooth (odontogram). Dated and kept: a finding that no longer
// holds gets removed_at instead of being deleted, so earlier examinations stay readable.
export const toothFindingEnum = pgEnum("tooth_finding", [
  "Çürük",
  "Mevcut Dolgu",
  "Kanal Tedavili",
  "Kron",
  "İmplant",
  "Eksik",
]);
export const toothFindings = pgTable(
  "tooth_findings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    toothNo: integer("tooth_no").notNull(),
    // M, D, O, B or L for surface findings (Çürük, Mevcut Dolgu); null for the whole tooth.
    surface: text("surface"),
    finding: toothFindingEnum("finding").notNull(),
    foundOn: date("found_on").notNull(),
    dentistId: text("dentist_id").references(() => user.id, { onDelete: "set null" }),
    notes: text("notes"),
    removedAt: timestamp("removed_at", { withTimezone: true }),
    removedBy: text("removed_by").references(() => user.id, { onDelete: "set null" }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tooth_findings_patient_idx").on(t.clinicId, t.patientId, t.foundOn)],
);

// KVKK: privacy notice given and explicit consents, append-only (the latest row per
// purpose is the current state; older rows are the proof). Purposes: src/lib/consents.ts.
export const consentPurposeEnum = pgEnum("consent_purpose", ["notice", "reminders", "education", "marketing"]);
export const patientConsents = pgTable(
  "patient_consents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    purpose: consentPurposeEnum("purpose").notNull(),
    granted: boolean("granted").notNull(),
    recordedBy: text("recorded_by").references(() => user.id, { onDelete: "set null" }),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("patient_consents_patient_idx").on(t.clinicId, t.patientId, t.purpose, t.recordedAt)],
);

// Phone calls to patients on the "Aranacak Hastalar" list: who called and when.
export const patientCalls = pgTable(
  "patient_calls",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    calledBy: text("called_by").references(() => user.id, { onDelete: "set null" }),
    calledAt: timestamp("called_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("patient_calls_patient_idx").on(t.clinicId, t.patientId, t.calledAt)],
);

// Prescriptions written for a patient. Items are a snapshot of what was printed.
export const prescriptions = pgTable(
  "prescriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    prescribedAt: date("prescribed_at").notNull(),
    dentistId: text("dentist_id").references(() => user.id, { onDelete: "set null" }),
    indication: text("indication"),
    items: jsonb("items").$type<PrescriptionLine[]>().notNull(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("prescriptions_clinic_number_idx").on(t.clinicId, t.number),
    index("prescriptions_patient_idx").on(t.clinicId, t.patientId, t.prescribedAt),
  ],
);

// Tıbbi anamnez: one row per patient, created on first save and overwritten after.
// `answers` is structured (src/lib/anamnesis.ts), so allergies, drugs and diseases can be searched later.
// The columns it replaced (diseases, allergies, blood_thinner, pregnant, medications, notes) are still in the
// database but unused; see docs/ertelenen-kararlar.md.
export const patientAnamnesis = pgTable("patient_anamnesis", {
  patientId: uuid("patient_id")
    .primaryKey()
    .references(() => patients.id, { onDelete: "cascade" }),
  clinicId: clinicId(),
  answers: jsonb("answers").$type<Partial<AnamnesisAnswers>>().notNull().default({}),
  updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Every save of an anamnesis, with the answers as they were then. No changed sections = confirmed as still correct.
export const anamnesisHistory = pgTable(
  "anamnesis_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    sections: text("sections").array().$type<SectionKey[]>().notNull(),
    answers: jsonb("answers").$type<Partial<AnamnesisAnswers>>().notNull(),
    /** Saved while reviewing the form the patient filled in. */
    fromPatientForm: boolean("from_patient_form").notNull().default(false),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("anamnesis_history_patient_idx").on(t.clinicId, t.patientId, t.createdAt)],
);

// The health form a patient fills in on the waiting-room tablet, opened by a time-limited link without signing in.
// One per patient; the row is deleted once the dentist has reviewed the answers.
export const patientHealthForms = pgTable("patient_health_forms", {
  patientId: uuid("patient_id")
    .primaryKey()
    .references(() => patients.id, { onDelete: "cascade" }),
  clinicId: clinicId(),
  /** SHA-256 of the link's token; the token itself is never stored. */
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  /** The number the link was sent to; null for a QR code shown in the clinic. A sent link asks for a code sent to the same number. */
  smsSentTo: text("sms_sent_to"),
  /** Wrong codes entered; the link stops working after a few. */
  failedAttempts: integer("failed_attempts").notNull().default(0),
  /** SHA-256 of the link's token and the last code. */
  codeHash: text("code_hash"),
  codeSentAt: timestamp("code_sent_at", { withTimezone: true }),
  codeExpiresAt: timestamp("code_expires_at", { withTimezone: true }),
  codesSent: integer("codes_sent").notNull().default(0),
  answers: jsonb("answers").$type<HealthFormAnswers>(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// İstirahat raporları, numbered RAP-<year>-<0001> per clinic. Kept like prescriptions.
export const medicalReports = pgTable(
  "medical_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    issuedAt: date("issued_at").notNull(),
    restDays: integer("rest_days").notNull(),
    diagnosis: text("diagnosis").notNull(),
    notes: text("notes"),
    dentistId: text("dentist_id").references(() => user.id, { onDelete: "set null" }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("medical_reports_clinic_number_idx").on(t.clinicId, t.number),
    index("medical_reports_patient_idx").on(t.clinicId, t.patientId, t.issuedAt),
  ],
);

export const consentStatusEnum = pgEnum("consent_status", CONSENT_STATUSES);

// Aydınlatılmış onam formları. Signing is recorded as a status, type and time; photos of the signed paper are in signed_files.
export const consentForms = pgTable(
  "consent_forms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    treatmentType: text("treatment_type").notNull(),
    treatmentCategory: text("treatment_category").notNull(),
    riskLevel: text("risk_level").notNull(),
    dentistId: text("dentist_id").references(() => user.id, { onDelete: "set null" }),
    status: consentStatusEnum("status").notNull().default("Bekliyor"),
    signatureType: text("signature_type"),
    signedAt: timestamp("signed_at", { withTimezone: true }),
    notes: text("notes"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("consent_forms_clinic_number_idx").on(t.clinicId, t.number),
    index("consent_forms_patient_idx").on(t.clinicId, t.patientId),
  ],
);

export const contractStatusEnum = pgEnum("contract_status", CONTRACT_STATUSES);

// Treatment / installment contracts, warranties and KVKK consents given to a patient.
export const contracts = pgTable(
  "contracts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    contractType: text("contract_type").notNull(),
    treatmentScope: text("treatment_scope").notNull(),
    dentistId: text("dentist_id").references(() => user.id, { onDelete: "set null" }),
    totalKurus: integer("total_kurus").notNull().default(0),
    downPaymentKurus: integer("down_payment_kurus").notNull().default(0),
    installmentCount: integer("installment_count").notNull().default(1),
    warrantyPeriod: text("warranty_period"),
    startDate: date("start_date").notNull(),
    status: contractStatusEnum("status").notNull().default("Onay Bekliyor"),
    signedDigitally: boolean("signed_digitally").notNull().default(false),
    notes: text("notes"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("contracts_clinic_number_idx").on(t.clinicId, t.number),
    index("contracts_patient_idx").on(t.clinicId, t.patientId),
  ],
);

// Photos of a consent form or contract the patient signed on paper, one row per page. The file is in
// the private Blob store at `pathname`; it is only served through the document's own files route.
export const signedFiles = pgTable(
  "signed_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    consentFormId: uuid("consent_form_id").references(() => consentForms.id, { onDelete: "cascade" }),
    contractId: uuid("contract_id").references(() => contracts.id, { onDelete: "cascade" }),
    pathname: text("pathname").notNull().unique(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("signed_files_patient_idx").on(t.clinicId, t.patientId),
    index("signed_files_consent_idx").on(t.consentFormId),
    index("signed_files_contract_idx").on(t.contractId),
    check("signed_files_one_document", sql`num_nonnulls(${t.consentFormId}, ${t.contractId}) = 1`),
  ],
);

// Radiology images and photos. The file lives in a private Vercel Blob store
// at `pathname`; it is only served through /api/images/[id]/file.
export const patientImages = pgTable(
  "patient_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    takenAt: date("taken_at").notNull(),
    dentistId: text("dentist_id").references(() => user.id, { onDelete: "set null" }),
    region: text("region"),
    notes: text("notes"),
    pathname: text("pathname").notNull().unique(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("patient_images_clinic_idx").on(t.clinicId, t.takenAt), index("patient_images_patient_idx").on(t.clinicId, t.patientId)],
);

// Clinic computers that send films with the connection agent (agent/). A row starts with a one-time
// code; pairing replaces the code with the computer's own key. Only SHA-256 hashes are stored.
export const xrayAgents = pgTable(
  "xray_agents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    /** The computer's name, known after pairing. */
    name: text("name"),
    codeHash: text("code_hash").unique(),
    codeExpiresAt: timestamp("code_expires_at", { withTimezone: true }),
    keyHash: text("key_hash").unique(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("xray_agents_clinic_idx").on(t.clinicId)],
);

// Films an agent sent that nobody has matched to a patient yet. Matching moves the row to
// patient_images; the file stays where it is.
export const incomingImages = pgTable(
  "incoming_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    agentId: uuid("agent_id")
      .notNull()
      .references(() => xrayAgents.id, { onDelete: "cascade" }),
    /** Path under the watched folder; often holds the patient's number. */
    fileName: text("file_name").notNull(),
    takenAt: date("taken_at").notNull(),
    /** SHA-256 of the file: an upload repeated after a lost answer is not stored twice. */
    contentHash: text("content_hash").notNull(),
    pathname: text("pathname").notNull().unique(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("incoming_images_hash_idx").on(t.clinicId, t.contentHash)],
);

// What an X-ray model found on an image. One row per image and model, so the same film is never
// sent (and paid for) twice; also kept when nothing was found.
export const xrayAnalyses = pgTable(
  "xray_analyses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    imageId: uuid("image_id")
      .notNull()
      .references(() => patientImages.id, { onDelete: "cascade" }),
    model: text("model").notNull(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("xray_analyses_image_idx").on(t.imageId, t.model), index("xray_analyses_patient_idx").on(t.clinicId, t.patientId)],
);

// Each finding with the dentist's decision. The model's own answer (type, model_tooth_no, box,
// confidence) is never changed, so its accuracy can be measured against the decisions.
export const xrayFindings = pgTable(
  "xray_findings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    analysisId: uuid("analysis_id")
      .notNull()
      .references(() => xrayAnalyses.id, { onDelete: "cascade" }),
    /** One of XRAY_FINDINGS (src/lib/ai/xray.ts). */
    type: text("type").notNull(),
    modelToothNo: integer("model_tooth_no"),
    /** Left, top, width and height as shares of the film. */
    box: jsonb("box").$type<[number, number, number, number]>().notNull(),
    confidence: real("confidence").notNull(),
    decision: text("decision", { enum: ["approved", "rejected"] }),
    /** The tooth the dentist approved it for. */
    toothNo: integer("tooth_no"),
    /** Rows this approval added to tooth_findings, to take back when the decision changes. */
    chartedIds: uuid("charted_ids").array().notNull().default([]),
    decidedBy: text("decided_by").references(() => user.id, { onDelete: "set null" }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (t) => [index("xray_findings_analysis_idx").on(t.analysisId), index("xray_findings_patient_idx").on(t.clinicId, t.patientId)],
);

export type PatientTreatmentRow = typeof patientTreatments.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;
export type SupplierRow = typeof suppliers.$inferSelect;
export type ExpenseRow = typeof expenses.$inferSelect;
export type StockItemRow = typeof stockItems.$inferSelect;

// In-app notifications (the bell). One row per recipient, so read state and
// "Temizle" are per user. Rows older than 90 days are removed by the daily cron.
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.clinicId, t.createdAt), index("notifications_created_idx").on(t.createdAt)],
);

// Who read or changed which clinic data, for KVKK accountability: every
// successful write through the API and every read of a patient's records.
// Rows are never edited; only the owner and admins can list them.
// Requests sent to a model, for the monthly limit and the cost. Numbers only: never the text.
export const aiRequests = pgTable(
  "ai_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    /** One of AI_TASKS (src/lib/ai/tasks.ts). */
    task: text("task").notNull(),
    model: text("model").notNull(),
    status: text("status", { enum: ["pending", "ok", "invalid", "failed"] }).notNull().default("pending"),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ai_requests_clinic_idx").on(t.clinicId, t.createdAt)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    // Kept when the user is deleted: the trail must outlive the account.
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    userName: text("user_name").notNull(),
    action: text("action").notNull(),
    /** Route pattern with ids replaced, e.g. /api/patients/:id/notes. */
    resource: text("resource").notNull(),
    /** The first id in the path (the record acted on, or the patient for /api/patients/:id/...). */
    recordId: text("record_id"),
    // No foreign key: the entry stays after the patient is deleted.
    patientId: uuid("patient_id"),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_clinic_idx").on(t.clinicId, t.createdAt), index("audit_log_patient_idx").on(t.clinicId, t.patientId, t.createdAt)],
);
