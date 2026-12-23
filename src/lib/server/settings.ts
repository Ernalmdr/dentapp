import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { CLINIC_SETTINGS_INPUT, CLINIC_SETTINGS_KEYS, CLINIC_SETTINGS_SCHEMAS, type ClinicSettings, type ClinicSettingsKey } from "@/lib/settings-schema";
import { DEFAULT_SETTINGS } from "@/lib/settings-types";

const cs = schema.clinicSettings;

/** A stored tab over its defaults, or the defaults if it is missing or no longer validates. */
function fromStored<K extends ClinicSettingsKey>(key: K, value: unknown): ClinicSettings[K] {
  const fallback = DEFAULT_SETTINGS[key] as ClinicSettings[K];
  if (value === undefined) return fallback;
  const merged = Array.isArray(fallback) ? value : { ...fallback, ...(value as object) };
  const parsed = CLINIC_SETTINGS_SCHEMAS[key].safeParse(merged);
  return parsed.success ? (parsed.data as ClinicSettings[K]) : fallback;
}

/** One tab, for checks that need nothing else. */
export async function getClinicSetting<K extends ClinicSettingsKey>(clinicId: string, key: K): Promise<ClinicSettings[K]> {
  const [row] = await db.select({ value: cs.value }).from(cs).where(and(eq(cs.clinicId, clinicId), eq(cs.key, key)));
  return fromStored(key, row?.value);
}

/**
 * All clinic-wide tabs, saved values over defaults (missing fields get their default).
 * The clinic name always comes from the clinic (organization) record.
 */
export async function getClinicSettings(clinicId: string): Promise<ClinicSettings> {
  const [rows, [org]] = await Promise.all([
    db.select({ key: cs.key, value: cs.value }).from(cs).where(eq(cs.clinicId, clinicId)),
    db.select({ name: schema.organization.name }).from(schema.organization).where(eq(schema.organization.id, clinicId)),
  ]);
  const stored = new Map(rows.map((r) => [r.key, r.value]));
  const result = Object.fromEntries(
    CLINIC_SETTINGS_KEYS.map((key) => [key, fromStored(key, stored.get(key))]),
  ) as ClinicSettings;
  if (org) result.clinic = { ...result.clinic, clinicName: org.name };
  return result;
}

/** Validates and saves one tab. Saving Klinik Bilgileri also renames the clinic. */
export async function saveClinicSettings<K extends ClinicSettingsKey>(
  clinicId: string,
  key: K,
  input: unknown,
  userId: string,
): Promise<ClinicSettings[K]> {
  const value = CLINIC_SETTINGS_INPUT[key].parse(input) as ClinicSettings[K];
  await db.transaction(async (tx) => {
    await tx
      .insert(cs)
      .values({ clinicId, key, value, updatedBy: userId })
      .onConflictDoUpdate({ target: [cs.clinicId, cs.key], set: { value, updatedBy: userId, updatedAt: new Date() } });
    if (key === "clinic") {
      const { clinicName } = value as ClinicSettings["clinic"];
      await tx.update(schema.organization).set({ name: clinicName }).where(eq(schema.organization.id, clinicId));
    }
  });
  return value;
}
