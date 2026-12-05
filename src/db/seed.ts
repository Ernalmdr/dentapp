/**
 * Seeds demo patients and this week's appointments into the oldest clinic
 * (register in the app first so a clinic exists).
 * Run with: npm run db:seed
 * Idempotent for patients (matched by TC Kimlik No); appointments are only
 * inserted when the table is empty.
 */
import { existsSync } from "node:fs";
for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

async function main() {
  // Imported after env is loaded.
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const postgres = (await import("postgres")).default;
  const { asc, count, eq } = await import("drizzle-orm");
  const schema = await import("./schema");
  const { patients: mockPatients } = await import("../lib/mock-data");
  const { initialAppointmentsList } = await import("../lib/appointments-data");
  const { fromDayAndTime } = await import("../lib/calendar-week");

  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  const db = drizzle(client, { schema });

  const [clinic] = await db.select().from(schema.organization).orderBy(asc(schema.organization.createdAt)).limit(1);
  if (!clinic) {
    console.error("No clinic yet. Register in the app first, then run the seed again.");
    process.exit(1);
  }
  const clinicId = clinic.id;
  console.log(`Seeding clinic "${clinic.name}".`);

  for (const p of mockPatients) {
    await db
      .insert(schema.patients)
      .values({
        clinicId,
        hsNo: p.hsNo,
        firstName: p.firstName,
        lastName: p.lastName,
        gender: p.gender,
        birthDate: p.birthDate,
        tcNo: p.tcNo,
        phone: p.phone,
        email: p.email,
        status: p.status,
        lastTreatment: p.lastTreatment,
        dentist: p.dentist,
        bloodGroup: p.bloodGroup,
        profession: p.profession,
        address: p.address,
        city: p.city,
        district: p.district,
        country: p.country,
        postalCode: p.postalCode,
        createdAt: new Date(p.registrationDate),
      })
      .onConflictDoNothing({ target: [schema.patients.clinicId, schema.patients.tcNo] });
  }
  console.log(`Patients: ${mockPatients.length} ensured.`);

  const [{ value: aptCount }] = await db.select({ value: count() }).from(schema.appointments).where(eq(schema.appointments.clinicId, clinicId));
  if (aptCount === 0) {
    const all = await db.select().from(schema.patients).where(eq(schema.patients.clinicId, clinicId));
    for (const a of initialAppointmentsList) {
      const match = all.find((p) => `${p.firstName} ${p.lastName}` === a.patientName);
      await db.insert(schema.appointments).values({
        clinicId,
        patientId: match?.id,
        patientName: a.patientName,
        phone: a.phone,
        dentist: a.dentist,
        treatment: a.treatment,
        startsAt: fromDayAndTime(a.day, a.time),
        status: a.status,
        notes: a.notes,
      });
    }
    console.log(`Appointments: ${initialAppointmentsList.length} inserted into the current week.`);
  } else {
    console.log("Appointments: table not empty, skipped.");
  }

  const [{ value: treatmentCount }] = await db
    .select({ value: count() })
    .from(schema.treatments)
    .where(eq(schema.treatments.clinicId, clinicId));
  if (treatmentCount === 0) {
    const { DEFAULT_TREATMENTS } = await import("../lib/treatment-catalog");
    const { toKurus } = await import("../lib/money");
    await db
      .insert(schema.treatments)
      .values(DEFAULT_TREATMENTS.map(({ price, ...t }) => ({ ...t, clinicId, priceKurus: toKurus(price) })));
    console.log(`Treatments: ${DEFAULT_TREATMENTS.length} inserted.`);
  } else {
    console.log("Treatments: catalog not empty, skipped.");
  }

  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
