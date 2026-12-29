import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

// Photos of consent forms and contracts signed on paper. The file store is a stub.
// Needs a migrated database (see clinic-isolation.itest.ts).

const { saveFile, deleteFiles } = vi.hoisted(() => ({ saveFile: vi.fn(), deleteFiles: vi.fn() }));
vi.mock("@/lib/server/image-storage", () => ({ readFile: vi.fn(), saveFile, deleteFiles }));

const [clinicId, otherClinicId, userId, patientId] = Array.from({ length: 4 }, () => randomUUID());
const photo = { body: Buffer.from("x"), contentType: "image/jpeg" as const, size: 1 };
const load = async () => ({
  ...(await import("@/db")),
  ...(await import("@/lib/server/signed-files")),
  ...(await import("@/lib/server/patient-documents")),
});

const newConsent = async () => {
  const { createConsentForm } = await load();
  const input = { patientId, treatmentType: "İmplant", treatmentCategory: "İmplantoloji", riskLevel: "Yüksek Risk", notes: null } as const;
  return createConsentForm(clinicId, input, userId);
};
const newContract = async () => {
  const { createContract } = await load();
  const input = { patientId, contractType: "Tedavi Sözleşmesi", treatmentScope: "İmplant", totalAmount: 100, downPayment: 0, installmentCount: 1, warrantyPeriod: null, notes: null } as const;
  return createContract(clinicId, input, userId);
};
const consent = async (id: string) => (await (await load()).listConsentForms(clinicId)).find((f) => f.id === id)!;
const contract = async (id: string) => (await (await load()).listContracts(clinicId)).find((c) => c.id === id)!;

beforeAll(async () => {
  const { db, schema } = await load();
  await db.insert(schema.organization).values([
    { id: clinicId, name: "İmza Testi", slug: `imza-${clinicId.slice(0, 8)}` },
    { id: otherClinicId, name: "Başka", slug: `imza-${otherClinicId.slice(0, 8)}` },
  ]);
  await db.insert(schema.user).values({ id: userId, name: "Ayşe", email: `imza-${userId}@test.local` });
  await db.insert(schema.member).values({ id: randomUUID(), organizationId: clinicId, userId, role: "hekim" });
  await db.insert(schema.patients).values({ id: patientId, clinicId, hsNo: "HS-1", firstName: "Ali", lastName: "Kaya", gender: "Erkek", birthDate: "1990-01-01", tcNo: "10000000146", phone: "5550000000" });
});
beforeEach(() => vi.clearAllMocks());

afterAll(async () => {
  const { db, schema } = await load();
  for (const id of [clinicId, otherClinicId]) await db.delete(schema.organization).where(eq(schema.organization.id, id));
  await db.delete(schema.user).where(eq(schema.user.id, userId));
});

it("signs a waiting consent form with its first photo and keeps the pages in order", async () => {
  const { addSignedFile } = await load();
  const { id } = await newConsent();
  const first = await addSignedFile("consent", clinicId, id, photo, userId);
  const signed = await consent(id);
  expect(signed).toMatchObject({ status: "İmzalandı", signatureType: "Islak İmza", fileIds: [first!.id] });

  const second = await addSignedFile("consent", clinicId, id, photo, userId);
  expect(await consent(id)).toMatchObject({ fileIds: [first!.id, second!.id], signedAt: signed.signedAt });
});

it("puts a waiting contract into force, and leaves a finished one as it is", async () => {
  const { addSignedFile, updateContract } = await load();
  const { id } = await newContract();
  await addSignedFile("contract", clinicId, id, photo, userId);
  expect(await contract(id)).toMatchObject({ status: "Yürürlükte", isSignedDigitally: true, fileIds: [expect.any(String)] });
  await updateContract(clinicId, id, { status: "Tamamlandı" });
  await addSignedFile("contract", clinicId, id, photo, userId);
  expect((await contract(id)).status).toBe("Tamamlandı");
});

it("keeps how older forms were signed", async () => {
  const { addSignedFile, updateConsentForm, db, schema } = await load();
  const { id } = await newConsent();
  const signedAt = new Date("2026-11-01T09:00:00Z");
  await db.update(schema.consentForms).set({ status: "İmzalandı", signatureType: "Dijital Tablet", signedAt }).where(eq(schema.consentForms.id, id));
  const before = { status: "İmzalandı", signatureType: "Dijital Tablet", signedAt: signedAt.toISOString() };

  await updateConsentForm(clinicId, id, { status: "İmzalandı" });
  expect(await consent(id)).toMatchObject(before);
  await expect(updateConsentForm(clinicId, id, { status: "Bekliyor" })).rejects.toThrow("değiştirilemez");
  await addSignedFile("consent", clinicId, id, photo, userId);
  expect(await consent(id)).toMatchObject(before);
});

it("deletes a photo without undoing the signature, which can then be taken back", async () => {
  const { addSignedFile, deleteSignedFile, updateConsentForm } = await load();
  const { id } = await newConsent();
  const file = (await addSignedFile("consent", clinicId, id, photo, userId))!;
  await expect(updateConsentForm(clinicId, id, { status: "Bekliyor" })).rejects.toThrow("fotoğraf");
  expect(await deleteSignedFile("consent", otherClinicId, id, file.id)).toBe(false);
  expect(await deleteSignedFile("contract", clinicId, id, file.id)).toBe(false);
  expect(deleteFiles).toHaveBeenLastCalledWith([]);
  expect(await deleteSignedFile("consent", clinicId, id, file.id)).toBe(true);
  expect(deleteFiles).toHaveBeenLastCalledWith([saveFile.mock.calls[0][0]]);
  expect(await consent(id)).toMatchObject({ status: "İmzalandı", fileIds: [] });

  await updateConsentForm(clinicId, id, { status: "Bekliyor" });
  expect(await consent(id)).toMatchObject({ status: "Bekliyor", signatureType: undefined, signedAt: undefined });
});

it("refuses cancelled forms and another clinic's", async () => {
  const { addSignedFile, updateConsentForm } = await load();
  const { id } = await newConsent();
  expect(await addSignedFile("consent", otherClinicId, id, photo, userId)).toBeNull();
  await updateConsentForm(clinicId, id, { status: "İptal Edildi" });
  await expect(addSignedFile("consent", clinicId, id, photo, userId)).rejects.toThrow("İptal");
  await expect(updateConsentForm(clinicId, id, { status: "İmzalandı" })).rejects.toThrow("İptal");
  expect(saveFile).not.toHaveBeenCalled();
});

it("lists the patient's documents by role, and warns on appointments while a consent form waits", async () => {
  const { markSigned, db, schema } = await load();
  const { getPatientDocuments } = await import("@/lib/server/document-library");
  const { createAppointment, listAppointments } = await import("@/lib/server/appointments");
  await db.delete(schema.consentForms).where(eq(schema.consentForms.patientId, patientId));
  const { id } = await newConsent();

  const all = await getPatientDocuments(clinicId, "owner", patientId);
  expect(all.records.find((r) => r.id === id)).toMatchObject({ type: "consent", signature: { state: "pending", fileIds: [] } });
  const desk = await getPatientDocuments(clinicId, "sekreter", patientId);
  expect(new Set(desk.records.map((r) => r.type))).toEqual(new Set(["contract"]));

  const base = { treatment: "İmplant", dentistId: userId, startsAt: "2026-12-30T09:00:00+03:00", status: "Bekliyor" } as const;
  await createAppointment(clinicId, { ...base, patientId, patientName: "Ali Kaya" }, userId);
  await createAppointment(clinicId, { ...base, startsAt: "2026-12-30T11:00:00+03:00", patientName: "Kayıtsız Kişi" }, userId);
  const flags = async () =>
    (await listAppointments(clinicId, new Date("2026-12-30T00:00:00+03:00"), new Date("2026-12-31T00:00:00+03:00"))).map((a) => a.consentPending);
  expect(await flags()).toEqual([true, false]);
  await markSigned(db, "consent", clinicId, id);
  expect(await flags()).toEqual([false, false]);
});

it("deletes the photos with the patient", async () => {
  const { addSignedFile, db, schema } = await load();
  const { deletePatient } = await import("@/lib/server/patients");
  const { id } = await newConsent();
  await addSignedFile("consent", clinicId, id, photo, userId);
  const paths = (await db.select().from(schema.signedFiles).where(eq(schema.signedFiles.patientId, patientId))).map((f) => f.pathname);
  expect(await deletePatient(clinicId, patientId)).toBe(true);
  expect(new Set(deleteFiles.mock.calls.at(-1)![0])).toEqual(new Set(paths));
});
