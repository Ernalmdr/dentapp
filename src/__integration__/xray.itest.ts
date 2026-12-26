import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import type { ClinicContext } from "@/lib/server/dal";

// X-ray analysis: stored once per film and model, and only a dentist's approval reaches the tooth chart.
// The model and the file store are stubs. Needs a migrated database (see clinic-isolation.itest.ts).

const { readFile } = vi.hoisted(() => ({ readFile: vi.fn() }));
vi.mock("@/lib/server/image-storage", () => ({ readFile, saveFile: vi.fn(), deleteFiles: vi.fn() }));

const [clinicId, userId, assistantId, patientId, imageId, photoId] = Array.from({ length: 6 }, () => randomUUID());
const as = (id: string) => ({ clinicId, user: { id }, role: "hekim" }) as unknown as ClinicContext;
const dentist = as(userId);
const load = async () => ({ ...(await import("@/db")), ...(await import("@/lib/server/xray")), ...(await import("@/lib/server/tooth-findings")) });
const model = vi.fn(async () =>
  Response.json({
    findings: [
      { type: "caries", tooth: 36, box: [0.7, 0.6, 0.05, 0.1], confidence: 0.9 },
      { type: "periapical_lesion", tooth: 46, box: [0.2, 0.7, 0.05, 0.05], confidence: 0.8 },
      { type: "crown", tooth: 11, box: [0.45, 0.3, 0.03, 0.1], confidence: 0.2 },
    ],
  }),
);

beforeAll(async () => {
  const film = await sharp({ create: { width: 200, height: 100, channels: 3, background: "gray" } }).png().toBuffer();
  readFile.mockImplementation(async () => ({ notModified: false, etag: "e", contentType: "image/png", stream: new Response(new Uint8Array(film)).body }));
  const { db, schema } = await load();
  await db.insert(schema.organization).values({ id: clinicId, name: "Röntgen Testi", slug: `rt-${clinicId.slice(0, 8)}` });
  await db.insert(schema.user).values([userId, assistantId].map((id) => ({ id, name: "Ayşe", email: `rt-${id}@test.local` })));
  await db.insert(schema.member).values([
    { id: randomUUID(), organizationId: clinicId, userId, role: "hekim" },
    { id: randomUUID(), organizationId: clinicId, userId: assistantId, role: "asistan" },
  ]);
  await db.insert(schema.patients).values({ id: patientId, clinicId, hsNo: "HS-1", firstName: "Ali", lastName: "Kaya", gender: "Erkek", birthDate: "1990-01-01", tcNo: "10000000146", phone: "5550000000" });
  const image = { clinicId, patientId, takenAt: "2026-12-01", contentType: "image/png", sizeBytes: 1 };
  await db.insert(schema.patientImages).values([
    { ...image, id: imageId, type: "Panoramik", pathname: `rt/${imageId}` },
    { ...image, id: photoId, type: "Ağız İçi Fotoğraf", pathname: `rt/${photoId}` },
  ]);
});

beforeEach(async () => {
  model.mockClear();
  vi.stubGlobal("fetch", model);
  vi.stubEnv("XRAY_BASE_URL", "https://xray.test");
  vi.stubEnv("XRAY_MODEL", "deneme-1");
  const { db, schema } = await load();
  await db.delete(schema.xrayAnalyses).where(eq(schema.xrayAnalyses.clinicId, clinicId));
  await db.delete(schema.toothFindings).where(eq(schema.toothFindings.clinicId, clinicId));
});

afterAll(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  const { db, schema } = await load();
  await db.delete(schema.organization).where(eq(schema.organization.id, clinicId));
  for (const id of [userId, assistantId]) await db.delete(schema.user).where(eq(schema.user.id, id));
});

it("asks the model once per film, again only for a new model", async () => {
  const { analyzeImage, getXrayAnalysis } = await load();
  expect(await getXrayAnalysis(clinicId, imageId)).toEqual({ analysis: null });
  const first = await analyzeImage(dentist, imageId);
  // The crown is under the threshold.
  expect(first?.analysis?.findings.map((f) => [f.type, f.tooth, f.chart, f.decision])).toEqual([
    ["caries", 36, "new", null],
    ["periapical_lesion", 46, "new", null],
  ]);
  expect(await analyzeImage(dentist, imageId)).toEqual(first);
  expect(model).toHaveBeenCalledTimes(1);
  vi.stubEnv("XRAY_MODEL", "deneme-2");
  expect((await analyzeImage(dentist, imageId))?.analysis?.model).toBe("deneme-2");
  expect(model).toHaveBeenCalledTimes(2);
});

it("sends no photos and nothing of another clinic", async () => {
  const { analyzeImage, getXrayAnalysis } = await load();
  await expect(analyzeImage(dentist, photoId)).rejects.toThrow("kapalı");
  expect(await analyzeImage({ ...dentist, clinicId: "baska" }, imageId)).toBeNull();
  expect(await getXrayAnalysis("baska", imageId)).toBeNull();
  expect(model).not.toHaveBeenCalled();
});

it("puts an approved finding on the chart, and takes back only its own", async () => {
  const { analyzeImage, decideFinding, changeToothFindings, listToothFindings } = await load();
  const [caries, lesion] = (await analyzeImage(dentist, imageId))!.analysis!.findings;
  const current = async () => (await listToothFindings(clinicId, patientId)).filter((f) => !f.removedAt).map((f) => [f.toothNo, f.surface, f.finding, f.foundOn]);
  await changeToothFindings(clinicId, patientId, { add: [{ toothNo: 37, surface: "O", finding: "Çürük" }], remove: [], foundOn: "2026-11-01" }, userId);

  await expect(decideFinding(as(assistantId), imageId, { findingId: caries.id, decision: "approved", tooth: 37, surfaces: ["O"] })).rejects.toThrow("hekim");
  await expect(decideFinding(dentist, imageId, { findingId: caries.id, decision: "approved", tooth: 37, surfaces: [] })).rejects.toThrow("yüzey");
  expect(await decideFinding({ ...dentist, clinicId: "baska" }, imageId, { findingId: caries.id, decision: "rejected" }).catch(() => null)).toBeNull();

  // The dentist corrected the tooth to 37, where O is already charted.
  const after = await decideFinding(dentist, imageId, { findingId: caries.id, decision: "approved", tooth: 37, surfaces: ["O", "D"] });
  expect(after?.analysis?.findings[0]).toMatchObject({ tooth: 37, decision: "approved" });
  expect(await current()).toEqual([[37, "O", "Çürük", "2026-11-01"], [37, "D", "Çürük", "2026-12-01"]]);

  await decideFinding(dentist, imageId, { findingId: caries.id, decision: null });
  expect(await current()).toEqual([[37, "O", "Çürük", "2026-11-01"]]);

  // No matching finding on the chart: only the decision is kept.
  await decideFinding(dentist, imageId, { findingId: lesion.id, decision: "approved", tooth: 46, surfaces: [] });
  expect(await current()).toHaveLength(1);
});
