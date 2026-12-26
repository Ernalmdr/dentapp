import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import sharp from "sharp";

// A clinic computer pairs with a code, sends a film, and staff match it with a patient.
// The file store is a stub. Needs a migrated database (see clinic-isolation.itest.ts).

const { saveFile, deleteFiles } = vi.hoisted(() => ({ saveFile: vi.fn(), deleteFiles: vi.fn() }));
vi.mock("@/lib/server/image-storage", () => ({ readFile: vi.fn(), saveFile, deleteFiles }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: vi.fn() }));

const [clinicId, otherClinicId, userId, patientId] = Array.from({ length: 4 }, () => randomUUID());
const load = async () => ({
  ...(await import("@/db")),
  ...(await import("@/lib/server/xray-agents")),
  ...(await import("@/lib/server/incoming-images")),
});
let film: Buffer;

async function pair(code: string) {
  const { POST } = await import("@/app/api/agent/pair/route");
  return POST(new Request("http://x/api/agent/pair", { method: "POST", body: JSON.stringify({ code, name: "RONTGEN-PC" }) }), undefined);
}

async function send(key: string, fileName: string, body: Buffer = film) {
  const { POST } = await import("@/app/api/agent/images/route");
  const form = new FormData();
  form.set("fileName", fileName);
  form.set("takenAt", "2026-12-26");
  form.set("file", new File([new Uint8Array(body)], "film", { type: "image/png" }));
  return POST(new Request("http://x/api/agent/images", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: form }), undefined);
}

const newKey = async () => {
  const { createPairingCode } = await load();
  return (await (await pair((await createPairingCode(clinicId, userId)).code)).json()).key as string;
};

beforeAll(async () => {
  film = await sharp({ create: { width: 20, height: 10, channels: 3, background: "gray" } }).png().toBuffer();
  const { db, schema } = await load();
  await db.insert(schema.organization).values([
    { id: clinicId, name: "Ajan Testi", slug: `demo-ajan-${clinicId.slice(0, 8)}` },
    { id: otherClinicId, name: "Gerçek Klinik", slug: `ajan-${otherClinicId.slice(0, 8)}` },
  ]);
  await db.insert(schema.user).values({ id: userId, name: "Ayşe", email: `ajan-${userId}@test.local` });
  await db.insert(schema.member).values({ id: randomUUID(), organizationId: clinicId, userId, role: "hekim" });
  await db.insert(schema.patients).values({ id: patientId, clinicId, hsNo: "HS-10248", firstName: "Ali", lastName: "Kaya", gender: "Erkek", birthDate: "1990-01-01", tcNo: "10000000146", phone: "5550000000" });
});

afterAll(async () => {
  const { db, schema } = await load();
  for (const id of [clinicId, otherClinicId]) await db.delete(schema.organization).where(eq(schema.organization.id, id));
  await db.delete(schema.user).where(eq(schema.user.id, userId));
});

it("pairs once per code, and not with an old or expired one", async () => {
  const { createPairingCode, listAgents, db, schema } = await load();
  const replaced = await createPairingCode(clinicId, userId);
  const { code } = await createPairingCode(clinicId, userId);
  expect((await pair(replaced.code)).status).toBe(404);
  const res = await pair(code.toLowerCase().replace("-", " "));
  expect(res.status).toBe(201);
  expect(await res.json()).toMatchObject({ clinicName: "Ajan Testi", key: expect.any(String) });
  expect((await pair(code)).status).toBe(404);
  expect((await listAgents(clinicId)).map((a) => a.name)).toEqual(["RONTGEN-PC"]);

  const late = await createPairingCode(clinicId, userId);
  await db.update(schema.xrayAgents).set({ codeExpiresAt: new Date(0) }).where(eq(schema.xrayAgents.clinicId, clinicId));
  expect((await pair(late.code)).status).toBe(404);
});

it("lets only the demo clinic connect a computer outside the live deployment", async () => {
  const { createPairingCode } = await load();
  await expect(createPairingCode(otherClinicId, userId)).rejects.toThrow("demo");
});

it("keeps a film waiting until its patient is confirmed", async () => {
  const { listIncoming, matchIncoming, db, schema } = await load();
  const key = await newKey();
  saveFile.mockClear();
  expect((await send(key, "Kaya/10248-pano.png")).status).toBe(201);
  expect((await send(key, "Kaya/10248-pano.png")).status).toBe(200);
  expect(saveFile).toHaveBeenCalledTimes(1);

  const [waiting, ...rest] = await listIncoming(clinicId);
  expect(rest).toEqual([]);
  expect(waiting).toMatchObject({ takenAt: "2026-12-26", suggestion: { patientId, patientName: "Ali Kaya" } });
  expect(await db.select().from(schema.patientImages).where(eq(schema.patientImages.clinicId, clinicId))).toEqual([]);

  const input = { patientId, type: "Panoramik" as const, region: null, notes: null };
  expect(await matchIncoming(otherClinicId, waiting.id, input, userId).catch(() => null)).toBeNull();
  await expect(matchIncoming(clinicId, waiting.id, { ...input, patientId: randomUUID() }, userId)).rejects.toThrow("Hasta");
  expect(await listIncoming(clinicId)).toHaveLength(1);

  expect(await matchIncoming(clinicId, waiting.id, input, userId)).toMatchObject({ id: waiting.id, patientName: "Ali Kaya", takenAt: "2026-12-26" });
  expect(await listIncoming(clinicId)).toEqual([]);
  expect(await matchIncoming(clinicId, waiting.id, input, userId)).toBeNull();
  const [image] = await db.select().from(schema.patientImages).where(eq(schema.patientImages.id, waiting.id));
  expect(image.pathname).toBe(saveFile.mock.calls[0][0]);
  expect(deleteFiles).not.toHaveBeenCalled();
});

it("refuses files that are not images, and computers the clinic disconnected", async () => {
  const { listAgents, listIncoming, revokeAgent } = await load();
  const key = await newKey();
  expect((await send(key, "a.png", Buffer.from("not an image"))).status).toBe(400);
  expect((await send("baska", "a.png")).status).toBe(401);
  const [agent] = await listAgents(clinicId);
  expect(await revokeAgent(otherClinicId, agent.id)).toBe(false);
  expect(await revokeAgent(clinicId, agent.id)).toBe(true);
  expect((await send(key, "a.png")).status).toBe(401);
  expect(await listIncoming(clinicId)).toEqual([]);
});
