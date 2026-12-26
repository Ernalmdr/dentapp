/**
 * Demo clinic seed: one clinic, one doctor account (src/lib/demo.ts) and the old mock data
 * (patients, this week's appointments, treatment catalog, patient treatments, payments, an invoice).
 *
 * Run with: npm run db:seed. Vercel builds run it too (scripts in package.json), unless DEMO_SEED=false
 * or the deployment is live (NEXT_PUBLIC_APP_MODE=live, src/lib/app-mode.ts).
 * Idempotent: each part is only created when it is missing, so it never touches real clinics or
 * data someone added to the demo clinic later.
 */
import { existsSync } from "node:fs";
import { DEFAULT_SETTINGS } from "../lib/settings-types";
import { EMPTY_ANSWERS, type AnamnesisAnswers } from "../lib/anamnesis";
for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

type PatientTreatmentSeed = {
  /** Catalog name, or free text when price is given. */
  name: string;
  price?: number;
  toothNo?: number;
  status: "Planlandı" | "Onaylandı" | "Devam Ediyor" | "Tamamlandı";
  invoice?: boolean;
};

type AccountSeed = {
  hsNo: string;
  treatments: PatientTreatmentSeed[];
  payments: { amount: number; method: "Nakit" | "Kredi Kartı" | "Havale/EFT"; daysAgo: number }[];
};

const ACCOUNTS: AccountSeed[] = [
  {
    hsNo: "HS-10248",
    treatments: [
      { name: "Kanal Tedavisi (İki Kanal)", toothNo: 36, status: "Tamamlandı", invoice: true },
      { name: "Kompozit Dolgu (Tek Yüzlü)", toothNo: 16, status: "Tamamlandı", invoice: true },
      { name: "İmplant", price: 18000, toothNo: 25, status: "Devam Ediyor" },
    ],
    payments: [
      { amount: 5000, method: "Kredi Kartı", daysAgo: 40 },
      { amount: 10000, method: "Havale/EFT", daysAgo: 12 },
    ],
  },
  {
    hsNo: "HS-10249",
    treatments: [
      { name: "Diş Taşı Temizliği (Detertraj)", status: "Tamamlandı" },
      { name: "Ofis Tipi Diş Beyazlatma (Bleaching)", status: "Planlandı" },
    ],
    payments: [{ amount: 1200, method: "Nakit", daysAgo: 20 }],
  },
  {
    hsNo: "HS-10250",
    treatments: [
      { name: "Kanal Tedavisi (Tek Kanal)", toothNo: 46, status: "Tamamlandı" },
      { name: "Zirkonyum Kron Kaplama (Üye Başı)", toothNo: 46, status: "Onaylandı" },
    ],
    payments: [{ amount: 3000, method: "Kredi Kartı", daysAgo: 7 }],
  },
  {
    hsNo: "HS-10251",
    treatments: [{ name: "Kompozit Dolgu (İki Yüzlü)", toothNo: 24, status: "Tamamlandı" }],
    payments: [{ amount: 1500, method: "Nakit", daysAgo: 30 }],
  },
  {
    hsNo: "HS-10252",
    treatments: [
      { name: "Komplikasyonlu Diş Çekimi", toothNo: 38, status: "Tamamlandı" },
      { name: "Kemik Grefti ve Membran Uygulaması", toothNo: 38, status: "Planlandı" },
    ],
    payments: [],
  },
];

const DEMO_CLINIC_INFO = {
  phone: "+90 232 000 00 00",
  authorizedPerson: "Mahir AÇIKALIN",
  email: "klinik@dentasphere.example",
  taxOffice: "Karşıyaka Vergi Dairesi",
  website: "www.dentasphere.example",
  taxNumber: "1111111111",
  cityDistrict: "İZMİR / KARŞIYAKA",
  address: "Örnek Mah. Deneme Cad. No: 1",
};

/** Clinic expenses from the old Finans mock data (dates relative to today). */
const EXPENSES = [
  {
    daysAgo: 16,
    category: "Laboratuvar & Protez",
    invoiceNo: "FT-2026-0842",
    amount: 6200,
    vatPercent: 20,
    accountType: "Cari Hesap",
    method: "Havale/EFT" as const,
    status: "Ödendi" as const,
    notes: "5 üye zirkon kron ve 2 adet e-max abutment teslimatı karşılığı laboratuvar faturası.",
    supplier: {
      name: "DentLab Protez Ltd.",
      taxOffice: "Kadıköy V.D.",
      taxNumber: "2849102948",
      contactPerson: "Ahmet Yılmaz",
      phone: "0532 555 10 20",
      landlinePhone: "0216 444 30 20",
      email: "muhasebe@dentlab.com",
      country: "TÜRKİYE",
      city: "İstanbul",
      district: "Kadıköy",
      postalCode: "34710",
      address: "Bağdat Cad. No: 142/5 Kadıköy / İstanbul",
      workingConditions: "30 Gün Vade",
      salesRep: "Murat Güven",
      salesRepPhone: "0533 111 22 33",
      salesRepEmail: "murat@dentlab.com",
      technician: "Kemal Usta",
      technicianPhone: "0535 999 88 77",
      technicianEmail: "kemal@dentlab.com",
    },
  },
  {
    daysAgo: 17,
    category: "Anestezi & İğne Uçları",
    invoiceNo: "MD-99104",
    amount: 3750,
    vatPercent: 10,
    accountType: "Cari Hesap",
    method: "Kredi Kartı" as const,
    status: "Ödendi" as const,
    notes: "10 kutu Septanest anestezi ve muhtelif uçlar.",
    supplier: {
      name: "Meda Dental Depo",
      taxOffice: "Marmara V.D.",
      taxNumber: "6190284712",
      contactPerson: "Seda Akman",
      phone: "0542 333 44 55",
      email: "siparis@medadental.com",
      country: "TÜRKİYE",
      city: "İstanbul",
      district: "Şişli",
      address: "Halaskargazi Cad. No: 88 Şişli / İstanbul",
      workingConditions: "Peşin",
    },
  },
  {
    daysAgo: 21,
    category: "Gayrimenkul Kirası",
    invoiceNo: "KIRA-2026-11",
    amount: 25000,
    vatPercent: 20,
    accountType: "Banka Hesabı",
    method: "Havale/EFT" as const,
    status: "Ödendi" as const,
    notes: "Klinik ana kat aylık kira bedeli.",
    supplier: {
      name: "Klinik Kira & Aidat",
      contactPerson: "Mülk Sahibi",
      phone: "0533 444 55 66",
      country: "TÜRKİYE",
      city: "İstanbul",
      district: "Kadıköy",
      address: "Fahrettin Kerim Gökay Cad. No: 44 Kadıköy",
      workingConditions: "Aylık",
    },
  },
];

const DEMO_NOTES = [
  "16 nolu dişe kompozit dolgu yapıldı. Anestezi komplikasyonsuz tamamlandı.",
  "36 nolu dişte kanal tedavisi tamamlandı. 1 hafta sonra kontrol randevusu verildi.",
  "25 nolu diş bölgesine implant uygulandı; iyileşme sonrası üst yapıya geçilecek.",
];

const DEMO_ANAMNESIS: AnamnesisAnswers = {
  ...EMPTY_ANSWERS,
  allergies: { answer: "yes", items: [{ kind: "penicillin", name: "Amoksisilin", reaction: "Kurdeşen, nefes darlığı", severity: "severe", note: "" }] },
  medications: {
    answer: "yes",
    items: [{ name: "Metformin", dose: "850 mg", frequency: "Günde 2" }],
    bloodThinner: { answer: "no", name: "", note: "" },
  },
  diseases: { ...EMPTY_ANSWERS.diseases, diabetes: { answer: "yes", detail: "Tip 2" } },
};

const DEMO_CONSENTS = [
  {
    form: { treatmentType: "Dental İmplant Cerrahi Operasyonu", treatmentCategory: "İmplantoloji", riskLevel: "Yüksek Risk", notes: "Sinüs yakınlığı nedeniyle riskler ayrıca anlatıldı." },
    signed: "Dijital Tablet" as const,
  },
  { form: { treatmentType: "Kanal Tedavisi (Endodontik Tedavi)", treatmentCategory: "Endodonti", riskLevel: "Standart Risk" }, signed: "Islak İmza" as const },
  { form: { treatmentType: "Gömülü 20 Yaş Dişi Cerrahi Çekimi", treatmentCategory: "Çene Cerrahisi", riskLevel: "Yüksek Risk" }, signed: null },
];

const DEMO_CONTRACTS = [
  {
    input: {
      contractType: "Tedavi Sözleşmesi",
      treatmentScope: "25 nolu diş implant ve zirkonyum üst yapı",
      totalAmount: 24000,
      downPayment: 8000,
      installmentCount: 4,
      warrantyPeriod: "İmplant gövdesi 10 yıl, üst yapı 5 yıl",
    },
    active: true,
  },
  {
    input: { contractType: "KVKK & Açık Rıza", treatmentScope: "Kişisel sağlık verilerinin işlenmesi için açık rıza", totalAmount: 0, downPayment: 0, installmentCount: 1 },
    active: true,
  },
  {
    input: {
      contractType: "Taksitli Ödeme Anlaşması",
      treatmentScope: "46 nolu diş kanal tedavisi ve zirkonyum kron",
      totalAmount: 9500,
      downPayment: 3000,
      installmentCount: 3,
    },
    active: false,
  },
];

const DEMO_PRESCRIPTION = {
  indication: "Kanal tedavisi sonrası ağrı ve enfeksiyon profilaksisi",
  items: [
    { medicine: "Augmentin BID 1000 mg 14 tablet", dosage: "1 Kutu", usage: "2x1 Tok", description: "12 saat arayla tok karnına" },
    { medicine: "Arveles 25 mg 20 film tablet", dosage: "1 Kutu", usage: "3x1 Tok", description: "Ağrı durumunda tok karnına" },
  ],
};

// Sample X-rays from public/, uploaded to the private Blob store for the first demo patients.
const DEMO_IMAGES = [
  { file: "xray-1.png", type: "Panoramik", region: "Tüm Çene", daysAgo: 2, notes: "Gömülü 38 numaralı dişin mandibular kanala yakınlığı." },
  { file: "xray-2.png", type: "Periapikal", region: "16 Molar", daysAgo: 9, notes: "16 kök ucunda şüpheli radyolüsensi, kanal tedavisi öncesi." },
  { file: "xray-3.png", type: "CBCT (3D)", region: "Sağ Üst Sinüs", daysAgo: 30, notes: "Sinüs tabanı kemik yüksekliği ölçümü, implant planlaması." },
  { file: "xray-4.png", type: "Bitewing", region: "Bilateral Premolar", daysAgo: 45, notes: "Arayüz başlangıç çürükleri taraması." },
] as const;

/** Lab jobs, one per patient; dates in days before today (negative: ahead). */
const LAB_JOBS: { hsNo: string; description: string; lab: string; fee: number; trips: { stage: string; sent: number; due: number; received?: number }[] }[] = [
  {
    hsNo: "HS-10250",
    description: "Zirkonyum kron, 46, A2",
    lab: "Estetik Diş Laboratuvarı",
    fee: 2400,
    trips: [
      { stage: "Altyapı Provası", sent: 12, due: 6, received: 6 },
      { stage: "Bitim", sent: 4, due: -5 },
    ],
  },
  { hsNo: "HS-10248", description: "İmplant üstü kron, 25, A3", lab: "Estetik Diş Laboratuvarı", fee: 3200, trips: [{ stage: "Altyapı Provası", sent: 9, due: 2, received: 1 }] },
  { hsNo: "HS-10252", description: "Gece plağı, üst çene", lab: "Merkez Dental Laboratuvar", fee: 900, trips: [{ stage: "Bitim", sent: 10, due: 2 }] },
];

async function main() {
  const { IS_LIVE } = await import("@/lib/app-mode");
  if (IS_LIVE) {
    console.log("[seed] NEXT_PUBLIC_APP_MODE=live, demo seed skipped.");
    return;
  }
  if (process.env.DEMO_SEED === "false") {
    console.log("[seed] DEMO_SEED=false, demo seed skipped.");
    return;
  }
  // Like scripts/migrate.mjs: builds without a database (CI, some previews) skip quietly.
  if (!process.env.DATABASE_URL) {
    console.log("[seed] DATABASE_URL not set, demo seed skipped.");
    return;
  }

  // Imported after env is loaded. Services need the react-server condition (see db:seed script).
  const { randomUUID } = await import("node:crypto");
  const { hashPassword } = await import("better-auth/crypto");
  const { and, count, eq } = await import("drizzle-orm");
  const { db, schema } = await import("./index");
  const demo = await import("../lib/demo");
  const { patients: mockPatients } = await import("../lib/mock-data");
  const { initialAppointmentsList } = await import("../lib/appointments-data");
  const { fromDayAndTime } = await import("../lib/calendar-week");
  const { listTreatments, resetTreatments } = await import("../lib/server/treatments");
  const { createPatientTreatment } = await import("../lib/server/patient-treatments");
  const { createPayment } = await import("../lib/server/payments");
  const { createInvoice } = await import("../lib/server/invoices");
  const { todayInClinic } = await import("../lib/server/scope");
  const { createExpense, expenseInput } = await import("../lib/server/expenses");
  const { createStockItem, stockItemInput } = await import("../lib/server/stock");
  const { DEMO_STOCK } = await import("./demo-stock");
  const { createNote } = await import("../lib/server/notes");
  const { saveAnamnesis } = await import("../lib/server/anamnesis");
  const { createPrescription } = await import("../lib/server/prescriptions");
  const docs = await import("../lib/server/patient-documents");
  const images = await import("../lib/server/images");
  const { readFile } = await import("node:fs/promises");

  // 1. Doctor account and clinic.
  let [doctor] = await db.select().from(schema.user).where(eq(schema.user.email, demo.DEMO_EMAIL));
  if (!doctor) {
    [doctor] = await db
      .insert(schema.user)
      .values({
        id: randomUUID(),
        name: demo.DEMO_DOCTOR_NAME,
        email: demo.DEMO_EMAIL,
        emailVerified: true,
        title: "Uzm. Dt.",
        specialty: "Endodonti",
        phone: "+905321112233",
      })
      .returning();
    await db.insert(schema.account).values({
      id: randomUUID(),
      accountId: doctor.id,
      providerId: "credential",
      userId: doctor.id,
      password: await hashPassword(demo.DEMO_PASSWORD),
    });
    console.log(`Demo doctor created: ${demo.DEMO_EMAIL}`);
  }

  let [membership] = await db.select().from(schema.member).where(eq(schema.member.userId, doctor.id)).limit(1);
  if (!membership) {
    const clinicId = randomUUID();
    await db.insert(schema.organization).values({ id: clinicId, name: demo.DEMO_CLINIC_NAME, slug: `${demo.DEMO_CLINIC_SLUG_PREFIX}${clinicId.slice(0, 8)}` });
    [membership] = await db
      .insert(schema.member)
      .values({ id: randomUUID(), organizationId: clinicId, userId: doctor.id, role: "owner" })
      .returning();
    console.log("Demo clinic created.");
  }
  const clinicId = membership.organizationId;

  // Its contact details, printed on documents. A real clinic starts with empty ones.
  await db
    .insert(schema.clinicSettings)
    .values({ clinicId, key: "clinic", value: { ...DEFAULT_SETTINGS.clinic, ...DEMO_CLINIC_INFO, clinicName: demo.DEMO_CLINIC_NAME }, updatedBy: doctor.id })
    .onConflictDoNothing();

  // 2. Treatment catalog.
  let catalog = await listTreatments(clinicId);
  if (catalog.length === 0) catalog = await resetTreatments(clinicId);

  // 3. Patients (matched by TC Kimlik No).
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
  // Demo clinics seeded before the sample name was corrected.
  await db
    .update(schema.patients)
    .set({ lastName: "Demir" })
    .where(and(eq(schema.patients.clinicId, clinicId), eq(schema.patients.lastName, "Demeir")));
  const patients = await db.select().from(schema.patients).where(eq(schema.patients.clinicId, clinicId));

  // 4. Appointments in the current week, only into an empty calendar.
  const [{ value: aptCount }] = await db.select({ value: count() }).from(schema.appointments).where(eq(schema.appointments.clinicId, clinicId));
  if (aptCount === 0) {
    await db.insert(schema.appointments).values(
      initialAppointmentsList.map((a) => ({
        clinicId,
        patientId: patients.find((p) => `${p.firstName} ${p.lastName}` === a.patientName)?.id,
        patientName: a.patientName,
        phone: a.phone,
        dentist: demo.DEMO_DOCTOR_NAME,
        treatment: a.treatment,
        startsAt: fromDayAndTime(a.day, a.time),
        status: a.status,
        notes: a.notes,
      })),
    );
  }

  // 5. Patient accounts: treatments, payments and one invoice, for patients with no treatments yet.
  const today = todayInClinic();
  const daysAgo = (n: number) => new Date(Date.parse(today) - n * 86_400_000).toISOString().slice(0, 10);
  for (const seed of ACCOUNTS) {
    const patient = patients.find((p) => p.hsNo === seed.hsNo);
    if (!patient) continue;
    const pt = schema.patientTreatments;
    const [{ value: existing }] = await db
      .select({ value: count() })
      .from(pt)
      .where(and(eq(pt.clinicId, clinicId), eq(pt.patientId, patient.id)));
    if (existing > 0) continue;

    const toInvoice: string[] = [];
    for (const t of seed.treatments) {
      const fromCatalog = t.price === undefined ? catalog.find((c) => c.name === t.name) : undefined;
      if (t.price === undefined && !fromCatalog) throw new Error(`Treatment "${t.name}" is not in the catalog.`);
      const created = await createPatientTreatment(
        clinicId,
        patient.id,
        fromCatalog
          ? { treatmentId: fromCatalog.id, toothNo: t.toothNo, status: t.status }
          : { name: t.name, price: t.price, toothNo: t.toothNo, status: t.status },
        doctor.id,
      );
      if (t.invoice && created) toInvoice.push(created.id);
    }
    for (const p of seed.payments) {
      await createPayment(clinicId, patient.id, { amount: p.amount, method: p.method, dentistId: doctor.id, paidAt: daysAgo(p.daysAgo) }, doctor.id);
    }
    if (toInvoice.length) {
      await createInvoice(
        clinicId,
        patient.id,
        {
          buyerName: `${patient.firstName} ${patient.lastName}`,
          buyerCity: patient.city ?? undefined,
          buyerDistrict: patient.district ?? undefined,
          buyerCountry: patient.country ?? undefined,
          items: toInvoice.map((patientTreatmentId) => ({ patientTreatmentId })),
        },
        doctor.id,
      );
    }
  }

  // 6. Clinic expenses, only into an empty expense list.
  const [{ value: expenseCount }] = await db.select({ value: count() }).from(schema.expenses).where(eq(schema.expenses.clinicId, clinicId));
  if (expenseCount === 0) {
    for (const { daysAgo: ago, ...x } of EXPENSES) {
      await createExpense(clinicId, expenseInput.parse({ ...x, expenseDate: daysAgo(ago) }), doctor.id);
    }
  }

  // Work at the dental lab, only while the clinic has none: one that misses its visit, one back at the clinic, one late.
  const [{ value: labCount }] = await db.select({ value: count() }).from(schema.labJobs).where(eq(schema.labJobs.clinicId, clinicId));
  if (labCount === 0) {
    const lab = await import("../lib/server/lab-jobs");
    for (const { hsNo, trips, ...job } of LAB_JOBS) {
      const patient = patients.find((p) => p.hsNo === hsNo);
      if (!patient) continue;
      const [first, ...next] = trips.map((t) => ({ stage: t.stage, sentOn: daysAgo(t.sent), dueOn: daysAgo(t.due) }));
      await lab.createLabJob(clinicId, lab.labJobInput.parse({ ...job, patientId: patient.id, dentistId: doctor.id, ...first }), doctor.id);
      const [row] = await db.select({ id: schema.labJobs.id }).from(schema.labJobs).where(and(eq(schema.labJobs.clinicId, clinicId), eq(schema.labJobs.patientId, patient.id)));
      for (const [i, { received }] of trips.entries()) {
        if (i > 0) await lab.sendLabJobAgain(clinicId, row.id, next[i - 1]);
        if (received !== undefined) await lab.updateLabJob(clinicId, row.id, { receivedOn: daysAgo(received) }, doctor.id);
      }
    }
  }

  // 7. Stock items, only into an empty stock list.
  const [{ value: stockCount }] = await db.select({ value: count() }).from(schema.stockItems).where(eq(schema.stockItems.clinicId, clinicId));
  if (stockCount === 0) {
    for (const item of DEMO_STOCK) await createStockItem(clinicId, stockItemInput.parse(item), doctor.id);
  }

  // 8. Clinical notes and a prescription for the first demo patient, only when the clinic has none.
  const firstPatient = patients.find((p) => p.hsNo === ACCOUNTS[0].hsNo);
  const [{ value: noteCount }] = await db.select({ value: count() }).from(schema.patientNotes).where(eq(schema.patientNotes.clinicId, clinicId));
  if (firstPatient && noteCount === 0) {
    for (const content of DEMO_NOTES) await createNote(clinicId, firstPatient.id, { content }, doctor.id);
  }
  const [{ value: rxCount }] = await db.select({ value: count() }).from(schema.prescriptions).where(eq(schema.prescriptions.clinicId, clinicId));
  if (firstPatient && rxCount === 0) {
    await createPrescription(clinicId, firstPatient.id, { prescribedAt: daysAgo(12), ...DEMO_PRESCRIPTION }, doctor.id);
  }

  const [{ value: anamnesisCount }] = await db.select({ value: count() }).from(schema.patientAnamnesis).where(eq(schema.patientAnamnesis.clinicId, clinicId));
  if (firstPatient && anamnesisCount === 0) await saveAnamnesis(clinicId, firstPatient.id, DEMO_ANAMNESIS, doctor.id);

  // 9. Consent forms and contracts for the account patients, only when the clinic has none.
  const [{ value: consentCount }] = await db.select({ value: count() }).from(schema.consentForms).where(eq(schema.consentForms.clinicId, clinicId));
  const [{ value: contractCount }] = await db.select({ value: count() }).from(schema.contracts).where(eq(schema.contracts.clinicId, clinicId));
  for (const [i, seed] of ACCOUNTS.slice(0, 3).entries()) {
    const patient = patients.find((p) => p.hsNo === seed.hsNo);
    if (!patient) continue;
    const consent = DEMO_CONSENTS[i];
    if (consentCount === 0 && consent) {
      const form = await docs.createConsentForm(clinicId, docs.consentInput.parse({ ...consent.form, patientId: patient.id }), doctor.id);
      if (consent.signed) await docs.updateConsentForm(clinicId, form.id, { status: "İmzalandı", signatureType: consent.signed });
    }
    const contract = DEMO_CONTRACTS[i];
    if (contractCount === 0 && contract) {
      const created = await docs.createContract(clinicId, docs.contractInput.parse({ ...contract.input, patientId: patient.id }), doctor.id);
      if (contract.active) await docs.updateContract(clinicId, created.id, { status: "Yürürlükte", isSignedDigitally: true });
    }
  }

  // 10. Sample X-rays, only when a Blob store is connected and the clinic has no images.
  // A failed upload must not fail the build, so it only logs.
  const blobReady = Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
  const [{ value: imageCount }] = await db.select({ value: count() }).from(schema.patientImages).where(eq(schema.patientImages.clinicId, clinicId));
  if (!blobReady) console.log("[seed] No Blob store configured, demo images skipped.");
  else if (imageCount === 0) {
    try {
      for (const [i, seed] of DEMO_IMAGES.entries()) {
        const patient = patients.find((p) => p.hsNo === ACCOUNTS[i % ACCOUNTS.length].hsNo);
        if (!patient) continue;
        const body = await readFile(`public/images/dashboard/${seed.file}`);
        const input = images.imageInput.parse({ patientId: patient.id, type: seed.type, region: seed.region, notes: seed.notes, takenAt: daysAgo(seed.daysAgo) });
        await images.createImage(clinicId, input, { body, contentType: "image/png", size: body.length }, doctor.id);
      }
    } catch (err) {
      console.error("[seed] Demo images could not be uploaded:", err);
    }
  }

  // 11. A few bell notifications, so the demo shows the feed. Only while the demo account has none
  // (the demo doctor is the only member, and members never get notified of their own actions).
  const [{ value: notificationCount }] = await db
    .select({ value: count() })
    .from(schema.notifications)
    .where(and(eq(schema.notifications.clinicId, clinicId), eq(schema.notifications.userId, doctor.id)));
  if (notificationCount === 0 && patients.length >= 3) {
    const ev = await import("../lib/notification-events");
    const name = (i: number) => `${patients[i].firstName} ${patients[i].lastName}`;
    const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);
    const tomorrowAt1030 = new Date(`${daysAgo(-1)}T07:30:00Z`); // 10:30 clinic time
    const samples = [
      { ...ev.appointmentMessage({ patientName: name(0), treatment: "Kanal Tedavisi", dentist: demo.DEMO_DOCTOR_NAME, startsAt: tomorrowAt1030.toISOString() }, "created"), at: 8, read: false },
      { ...ev.paymentMessage({ patientId: patients[1].id, patientName: name(1), amount: 2500, method: "Kredi Kartı" }), at: 45, read: false },
      { ...ev.lowStockMessage({ name: "A2 Kompozit Tüp", quantity: 2, unit: "Adet", minThreshold: 5 }), at: 180, read: true },
      { ...ev.imageMessage({ patientId: patients[2].id, patientName: name(2), type: "Panoramik" }), at: 26 * 60, read: true },
    ];
    await db.insert(schema.notifications).values(
      samples.map(({ at, read, ...m }) => ({ clinicId, userId: doctor.id, ...m, createdAt: minutesAgo(at), readAt: read ? minutesAgo(at) : null })),
    );
  }

  console.log(`Demo clinic ready. Sign in with ${demo.DEMO_EMAIL} / ${demo.DEMO_PASSWORD}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
