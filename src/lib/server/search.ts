import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { schema } from "@/db";

/** Lower case with Turkish letters, whatever the database locale is. */
const folded = (value: unknown) => sql`lower(translate(${value}, 'İIŞĞÜÖÇ', 'iışğüöç'))`;

/** Whether `value` contains the search text, ignoring case the Turkish way. */
export const containsText = (value: unknown, search: string): SQL =>
  sql`${folded(value)} like ${`%${search.toLocaleLowerCase("tr-TR").replace(/[\\%_]/g, "\\$&")}%`}`;

/** Whether the patient's full name contains the search text. */
export const patientNameContains = (search: string): SQL =>
  containsText(sql`concat_ws(' ', ${schema.patients.firstName}, ${schema.patients.lastName})`, search);
