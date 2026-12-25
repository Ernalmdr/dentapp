import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";

// The AI gate: what is counted, the monthly limit and the clinic's switches. The provider is a stub.
// Needs a migrated database (see clinic-isolation.itest.ts).

const clinicId = randomUUID();
const userId = randomUUID();
const clinic = { clinicId, user: { id: userId } };
const request = { system: "s", user: "gizli metin", schema: z.object({ a: z.number() }), maxTokens: 10 };
const load = async () => ({ ...(await import("@/db")), ...(await import("@/lib/server/ai")) });
const answer = (content: string, status = 200) =>
  vi.stubGlobal("fetch", async () => Response.json({ choices: [{ message: { content } }], usage: { prompt_tokens: 100, completion_tokens: 20 } }, { status }));

beforeAll(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { db, schema } = await load();
  await db.insert(schema.organization).values({ id: clinicId, name: "Yapay Zekâ Testi", slug: `yz-${clinicId.slice(0, 8)}` });
  await db.insert(schema.user).values({ id: userId, name: "Ayşe", email: `yz-${userId}@test.local` });
});

beforeEach(async () => {
  const { db, schema } = await load();
  await db.delete(schema.aiRequests).where(eq(schema.aiRequests.clinicId, clinicId));
  vi.stubEnv("AI_BASE_URL", "https://ai.test/v1");
  vi.stubEnv("AI_MODEL", "test-model");
  vi.stubEnv("AI_MONTHLY_LIMIT", "2");
});

afterAll(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  const { db, schema } = await load();
  await db.delete(schema.organization).where(eq(schema.organization.id, clinicId));
  await db.delete(schema.user).where(eq(schema.user.id, userId));
});

describe("AI requests", () => {
  it("keeps the numbers of a request, not its text", async () => {
    const { db, schema, runAiTask } = await load();
    answer('{"a":1}');
    expect(await runAiTask(clinic, "question", request)).toEqual({ a: 1 });
    const rows = await db.select().from(schema.aiRequests).where(eq(schema.aiRequests.clinicId, clinicId));
    expect(rows).toMatchObject([{ task: "question", model: "test-model", status: "ok", inputTokens: 100, outputTokens: 20 }]);
    expect(JSON.stringify(rows)).not.toContain("gizli");
  });

  it("stops at the monthly limit, also for requests sent together", async () => {
    const { runAiTask, getAiStatus } = await load();
    answer('{"a":1}');
    const results = await Promise.allSettled([1, 2, 3, 4].map(() => runAiTask(clinic, "question", request)));
    expect(results.filter((r) => r.status === "fulfilled").length).toBeLessThanOrEqual(2);
    expect((await getAiStatus(clinicId)).used).toBeLessThanOrEqual(2);
  });

  it("does not count what the provider never answered", async () => {
    const { runAiTask, getAiStatus } = await load();
    answer("", 500);
    await expect(runAiTask(clinic, "question", request)).rejects.toThrow("ulaşılamadı");
    expect(await getAiStatus(clinicId)).toMatchObject({ used: 0, limit: 2 });
  });

  it("is off without a provider and when the clinic switched the task off", async () => {
    const { runAiTask, getAiStatus, db, schema } = await load();
    const { DEFAULT_SETTINGS } = await import("@/lib/settings-types");
    await db.insert(schema.clinicSettings).values({ clinicId, key: "ai", value: { ...DEFAULT_SETTINGS.ai, questionUnderstanding: false } });
    await expect(runAiTask(clinic, "question", request)).rejects.toThrow("kapalı");
    expect((await getAiStatus(clinicId)).tasks).toEqual(["guideDraft", "noteSummary"]);
    vi.stubEnv("AI_BASE_URL", "");
    await expect(runAiTask(clinic, "noteSummary", request)).rejects.toThrow("bağlı değil");
    expect(await getAiStatus(clinicId)).toMatchObject({ model: null, tasks: [] });
  });
});
