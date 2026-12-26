import "server-only";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { INVALID_TC_MESSAGE, isValidTcNo } from "@/lib/identity";
import { IMPORT_BATCH, PersonIndex, type PersonKey } from "@/lib/patient-import";
import { lastHsNumber, patientWithGaps } from "./patients";

/** Only the name is required: the lists of old programs have gaps, which are filled in later on the patient's card. */
const importedPatient = patientWithGaps.omit({ status: true }).extend({
  tcNo: patientWithGaps.shape.tcNo.refine((v) => !v || isValidTcNo(v), INVALID_TC_MESSAGE),
  phone: patientWithGaps.shape.phone.nullable(),
  registrationDate: z.iso.date().nullable(),
});

export const patientImportInput = z.object({
  status: patientWithGaps.shape.status.unwrap(),
  patients: z.array(importedPatient).min(1).max(IMPORT_BATCH),
});

/**
 * Adds the patients who are not in the clinic yet; `skipped` lists the positions of the others.
 * Sending the same batch again adds nothing, so a broken import can simply be continued.
 */
export async function importPatients(
  clinicId: string,
  { status, patients: incoming }: z.infer<typeof patientImportInput>,
  userId: string,
): Promise<{ created: number; skipped: number[] }> {
  const { patients } = schema;
  return db.transaction(async (tx) => {
    // One import at a time per clinic, so two of them cannot add the same patient or take the same number.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`patient-import:${clinicId}`}))`);
    const known = new PersonIndex<PersonKey>(
      await tx
        .select({ firstName: patients.firstName, lastName: patients.lastName, tcNo: patients.tcNo, passportNo: patients.passportNo, birthDate: patients.birthDate, phone: patients.phone })
        .from(patients)
        .where(eq(patients.clinicId, clinicId)),
    );
    let hsNumber = await lastHsNumber(clinicId, tx);
    const skipped: number[] = [];
    const rows = incoming.flatMap(({ registrationDate, ...patient }, i) => {
      if (known.find(patient)) {
        skipped.push(i);
        return [];
      }
      known.add({ ...patient, phone: patient.phone ?? "" });
      return [{
        ...patient,
        phone: patient.phone ?? "",
        email: patient.email || null,
        status,
        clinicId,
        hsNo: `HS-${++hsNumber}`,
        createdBy: userId,
        ...(registrationDate ? { createdAt: new Date(registrationDate) } : {}),
      }];
    });
    if (rows.length > 0) await tx.insert(patients).values(rows);
    return { created: rows.length, skipped };
  });
}
