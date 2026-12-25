import "server-only";
import { and, count, eq, gte, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { completeJson, type AiRequest } from "@/lib/ai/chat";
import { aiConfigFromEnv } from "@/lib/ai/config";
import { AI_TASKS, type AiStatus, type AiTask } from "@/lib/ai/tasks";
import { IS_LIVE } from "@/lib/app-mode";
import { isDemoClinicSlug } from "@/lib/demo";
import { dayRangeInstants } from "@/lib/reports";
import type { AiSupportSettings } from "@/lib/settings-types";
import { ConflictError, UpstreamError } from "./errors";
import { todayInClinic } from "./scope";
import { getClinicSetting } from "./settings";

const r = schema.aiRequests;

/** The Ayarlar > AI Destek switch of each task. */
const SWITCHES: Record<AiTask, keyof AiSupportSettings> = {
  guideDraft: "patientInfoText",
  noteSummary: "noteSummarization",
  question: "questionUnderstanding",
};

/**
 * No model is used next to real patient data until the legal questions are settled
 * (docs/ertelenen-kararlar.md), even when a provider is configured.
 */
const connectedConfig = () => (IS_LIVE ? null : aiConfigFromEnv());

const DEFAULT_MONTHLY_LIMIT = 1000;
/** Anyone can sign in to the demo clinic, so it gets less. */
const DEMO_MONTHLY_LIMIT = 200;

async function monthlyLimit(clinicId: string): Promise<number> {
  const limit = Number(process.env.AI_MONTHLY_LIMIT) || DEFAULT_MONTHLY_LIMIT;
  const [clinic] = await db.select({ slug: schema.organization.slug }).from(schema.organization).where(eq(schema.organization.id, clinicId));
  return isDemoClinicSlug(clinic?.slug) ? Math.min(limit, DEMO_MONTHLY_LIMIT) : limit;
}

/** Requests of this calendar month; the ones the provider never answered are free and do not count. */
async function usedThisMonth(clinicId: string): Promise<number> {
  const firstDay = `${todayInClinic().slice(0, 7)}-01`;
  const from = dayRangeInstants({ from: firstDay, to: firstDay }).from;
  const [row] = await db
    .select({ value: count() })
    .from(r)
    .where(and(eq(r.clinicId, clinicId), gte(r.createdAt, from), ne(r.status, "failed")));
  return row.value;
}

export async function getAiStatus(clinicId: string): Promise<AiStatus> {
  const config = connectedConfig();
  if (!config) return { model: null, tasks: [], used: 0, limit: 0 };
  const [settings, used, limit] = await Promise.all([getClinicSetting(clinicId, "ai"), usedThisMonth(clinicId), monthlyLimit(clinicId)]);
  return { model: config.model, tasks: AI_TASKS.filter((task) => settings[SWITCHES[task]]), used, limit };
}

/**
 * Runs one task for a member and counts it. The row is written before the request, so requests
 * sent at the same moment cannot pass the limit together. Only numbers are kept, never the text.
 */
export async function runAiTask<T>({ clinicId, user }: { clinicId: string; user: { id: string } }, task: AiTask, request: AiRequest<T>): Promise<T> {
  const config = connectedConfig();
  if (!config) throw new ConflictError("Yapay zekâ henüz bağlı değil.");
  const settings = await getClinicSetting(clinicId, "ai");
  if (!settings[SWITCHES[task]]) throw new ConflictError("Bu özellik Ayarlar > AI Destek sayfasında kapalı.");

  const [{ id }] = await db.insert(r).values({ clinicId, userId: user.id, task, model: config.model }).returning({ id: r.id });
  const [used, limit] = await Promise.all([usedThisMonth(clinicId), monthlyLimit(clinicId)]);
  if (used > limit) {
    await db.delete(r).where(eq(r.id, id));
    throw new ConflictError(`Bu ayki yapay zekâ sınırına (${limit} istek) ulaşıldı.`);
  }

  const result = await completeJson(config, request);
  await db.update(r).set({ status: result.status, ...result.usage }).where(eq(r.id, id));
  if (result.status === "ok") return result.data;
  throw new UpstreamError(result.status === "invalid" ? "Yapay zekâdan kullanılabilir bir yanıt gelmedi. Tekrar deneyin." : "Yapay zekâ servisine ulaşılamadı. Biraz sonra tekrar deneyin.");
}
