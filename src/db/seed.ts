/**
 * Seeds demo patients and this week's appointments, plus one login.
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
  const { count } = await import("drizzle-orm");
  const schema = await import("./schema");
  const { patients: mockPatients } = await import("../lib/mock-data");
  const { initialAppointmentsList } = await import("../lib/appointments-data");
  const { fromDayAndTime } = await import("../lib/calendar-week");

  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  const db = drizzle(client, { schema });

  for (const p of mockPatients) {
    await db
      .insert(schema.patients)
      .values({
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
      .onConflictDoNothing({ target: schema.patients.tcNo });
  }
  console.log(`Patients: ${mockPatients.length} ensured.`);

  const [{ value: aptCount }] = await db.select({ value: count() }).from(schema.appointments);
  if (aptCount === 0) {
    const all = await db.select().from(schema.patients);
    for (const a of initialAppointmentsList) {
      const match = all.find((p) => `${p.firstName} ${p.lastName}` === a.patientName);
      await db.insert(schema.appointments).values({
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

  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
