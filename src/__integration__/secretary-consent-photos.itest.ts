import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { DEFAULT_SETTINGS } from "@/lib/settings-types";

// The clinic may let its secretary add photos of signed consent forms, and nothing more.
// The real routes, with a stubbed session and file store. Needs a migrated database.

const { getSession, saveFile } = vi.hoisted(() => ({ getSession: vi.fn(), saveFile: vi.fn() }));
vi.mock("@/lib/server/auth", () => ({ auth: { api: { getSession } } }));
vi.mock("@/lib/server/image-storage", () => ({ readFile: vi.fn(), saveFile, deleteFiles: vi.fn() }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: vi.fn() }));

const [clinicId, userId, patientId] = Array.from({ length: 3 }, () => randomUUID());
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
let consentId: string;

const setOpen = async (secretaryConsentPhotos: boolean) => {
  const { saveClinicSettings } = await import("@/lib/server/settings");
  await saveClinicSettings(clinicId, "access", { ...DEFAULT_SETTINGS.access, secretaryConsentPhotos }, userId);
};
const setRole = async (role: string) => {
  const { db, schema } = await import("@/db");
  await db.update(schema.member).set({ role }).where(eq(schema.member.userId, userId));
};
const upload = async () => {
  const { POST } = await import("@/app/api/consent-forms/[id]/files/route");
  const body = new FormData();
  body.set("file", new File([PNG], "imza.png", { type: "image/png" }));
  return POST(new Request("http://localhost/api/consent-forms/x/files", { method: "POST", body }), { params: Promise.resolve({ id: consentId }) });
};
const consentRecord = async () => {
  const { GET } = await import("@/app/api/patients/[id]/documents/route");
  const list = await (await GET(new Request("http://localhost/api/patients/x/documents"), { params: Promise.resolve({ id: patientId }) })).json();
  return { types: list.types as string[], consent: list.records.find((r: { type: string }) => r.type === "consent") };
};

beforeAll(async () => {
  const { db, schema } = await import("@/db");
  await db.insert(schema.organization).values({ id: clinicId, name: "Sekreter Testi", slug: `sekreter-${clinicId.slice(0, 8)}` });
  const user = { id: userId, name: "Ayşe", email: `sekreter-${userId}@test.local`, emailVerified: true, twoFactorEnabled: true };
  await db.insert(schema.user).values(user);
  await db.insert(schema.member).values({ id: randomUUID(), organizationId: clinicId, userId, role: "sekreter" });
  await db.insert(schema.patients).values({ id: patientId, clinicId, hsNo: "HS-1", firstName: "Ali", lastName: "Kaya", gender: "Erkek", birthDate: "1990-01-01", tcNo: "10000000146", phone: "5550000000" });
  getSession.mockResolvedValue({ user, session: { activeOrganizationId: clinicId } });
  const { createConsentForm } = await import("@/lib/server/patient-documents");
  consentId = (await createConsentForm(clinicId, { patientId, treatmentType: "İmplant", treatmentCategory: "İmplantoloji", riskLevel: "Yüksek Risk", notes: null }, userId)).id;
});
beforeEach(() => saveFile.mockClear());

afterAll(async () => {
  const { db, schema } = await import("@/db");
  await db.delete(schema.organization).where(eq(schema.organization.id, clinicId));
  await db.delete(schema.user).where(eq(schema.user.id, userId));
});

it("is closed until the clinic opens it", async () => {
  expect((await upload()).status).toBe(403);
  expect((await consentRecord()).consent).toBeUndefined();
  expect(saveFile).not.toHaveBeenCalled();
});

it("lets the secretary add the photo, which signs the form", async () => {
  await setOpen(true);
  const before = await consentRecord();
  expect(before.types).not.toContain("consent");
  expect(before.consent).toMatchObject({ id: consentId, addOnly: true, signature: { state: "pending" } });
  expect((await upload()).status).toBe(201);
  expect((await consentRecord()).consent.signature).toMatchObject({ state: "signed", fileIds: [expect.any(String)] });
});

it("does not open the form, its photos or other clinical records", async () => {
  const [fileId] = (await consentRecord()).consent.signature.fileIds;
  const req = (method = "GET", body?: string) => new Request("http://localhost/api/x", { method, body });
  const file = await import("@/app/api/consent-forms/[id]/files/[fileId]/route");
  const forms = await import("@/app/api/consent-forms/route");
  const form = await import("@/app/api/consent-forms/[id]/route");
  const treatments = await import("@/app/api/patients/[id]/treatments/route");
  const params = Promise.resolve({ id: consentId, fileId });
  const responses = [
    await file.GET(req(), { params }),
    await file.DELETE(req("DELETE"), { params }),
    await forms.GET(req(), {}),
    await form.PATCH(req("PATCH", JSON.stringify({ status: "İptal Edildi" })), { params }),
    await treatments.GET(req(), { params: Promise.resolve({ id: patientId }) }),
  ];
  expect(responses.map((r) => r.status)).toEqual([403, 403, 403, 403, 403]);
});

it("changes nothing for the other roles, and closes again", async () => {
  await setRole("asistan");
  expect((await consentRecord()).consent.addOnly).toBeUndefined();
  await setRole("sekreter");
  await setOpen(false);
  expect((await upload()).status).toBe(403);
});
