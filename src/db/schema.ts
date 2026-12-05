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
} from "drizzle-orm/pg-core";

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
export const appointmentStatusEnum = pgEnum("appointment_status", [
  "Bekliyor",
  "Devam Ediyor",
  "Tamamlandı",
  "İptal",
]);

export const patients = pgTable(
  "patients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: clinicId(),
    hsNo: text("hs_no").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    gender: genderEnum("gender").notNull(),
    birthDate: date("birth_date").notNull(),
    tcNo: text("tc_no").notNull(),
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
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("patients_clinic_hs_no_idx").on(t.clinicId, t.hsNo),
    uniqueIndex("patients_clinic_tc_no_idx").on(t.clinicId, t.tcNo),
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
    dentist: text("dentist").notNull(),
    treatment: text("treatment").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(45),
    status: appointmentStatusEnum("status").notNull().default("Bekliyor"),
    notes: text("notes"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("appointments_clinic_starts_at_idx").on(t.clinicId, t.startsAt),
    index("appointments_patient_id_idx").on(t.patientId),
  ],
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
