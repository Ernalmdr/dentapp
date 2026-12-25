import type { AiConfig } from "./chat";

/** The provider from the environment, or null while none is connected. Server only: holds the key. */
export function aiConfigFromEnv(env: Record<string, string | undefined> = process.env): AiConfig | null {
  const { AI_BASE_URL, AI_API_KEY, AI_MODEL, AI_EXTRA_BODY } = env;
  if (!AI_BASE_URL || !AI_MODEL) return null;
  let extraBody: Record<string, unknown> = { temperature: 0 };
  if (AI_EXTRA_BODY) {
    try {
      extraBody = JSON.parse(AI_EXTRA_BODY);
    } catch {
      console.error("[ai] AI_EXTRA_BODY is not valid JSON; AI stays off");
      return null;
    }
  }
  return { baseUrl: AI_BASE_URL.replace(/\/+$/, ""), apiKey: AI_API_KEY ?? "", model: AI_MODEL, extraBody };
}
