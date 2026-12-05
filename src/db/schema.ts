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
  title: text("title").notNull().default("Diş Hekimi"),
  clinicRole: text("clinic_role").notNull().default("Hekim"),
  specialty: text("specialty"),
  phone: text("phone"),
  clinicName: text("clinic_name")
    .notNull()
    .default("DentaSphere Ağız ve Diş Sağlığı Polikliniği"),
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
    hsNo: text("hs_no").notNull().unique(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    gender: genderEnum("gender").notNull(),
    birthDate: date("birth_date").notNull(),
    tcNo: text("tc_no").notNull().unique(),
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
  (t) => [index("patients_last_name_idx").on(t.lastName)],
);

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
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
    index("appointments_starts_at_idx").on(t.startsAt),
    index("appointments_patient_id_idx").on(t.patientId),
  ],
);

export type PatientRow = typeof patients.$inferSelect;
export type NewPatientRow = typeof patients.$inferInsert;
export type AppointmentRow = typeof appointments.$inferSelect;
export type NewAppointmentRow = typeof appointments.$inferInsert;
