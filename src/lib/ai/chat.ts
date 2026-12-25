import type { z } from "zod";

// One request to a language model that must answer with JSON. Speaks the chat completions format that
// OpenAI, turkdeep, Bulutistan, vLLM and Ollama share, so changing the provider is a change of settings, not of code.

export interface AiConfig {
  /** Up to and including the version, e.g. https://api.example.com/v1 */
  baseUrl: string;
  /** Empty for an own server without a key. */
  apiKey: string;
  model: string;
  /** Provider-specific request fields, e.g. to turn off thinking. */
  extraBody: Record<string, unknown>;
}

export interface AiUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface AiRequest<T> {
  /** Fixed text, sent first and unchanged so that providers with a prompt cache charge less for it. */
  system: string;
  user: string;
  schema: z.ZodType<T>;
  maxTokens: number;
}

/** `invalid`: the model answered, but not with usable JSON. `failed`: it did not answer. */
export type AiResult<T> = { status: "ok"; data: T; usage: AiUsage } | { status: "invalid" | "failed"; usage: AiUsage };

const TIMEOUT_MS = 25_000;
/** A second try only after an unusable answer or a passing server problem. */
const ATTEMPTS = 2;

/** The JSON object in the answer, without the thinking or code fence some models put around it. */
export function extractJson(text: string): unknown {
  const answer = text.replace(/<think>[\s\S]*?<\/think>/g, "");
  const [start, end] = [answer.indexOf("{"), answer.lastIndexOf("}")];
  if (start < 0 || end < start) return undefined;
  try {
    return JSON.parse(answer.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

interface ChatResponse {
  choices?: { message?: { content?: string | null } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

/** Never throws. Neither the request nor the answer is logged: both may hold clinic data. */
export async function completeJson<T>(config: AiConfig, { system, user, schema, maxTokens }: AiRequest<T>): Promise<AiResult<T>> {
  const usage: AiUsage = { inputTokens: 0, outputTokens: 0 };
  let status: "invalid" | "failed" = "failed";

  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const res = await fetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", ...(config.apiKey && { authorization: `Bearer ${config.apiKey}` }) },
        body: JSON.stringify({
          model: config.model,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          max_tokens: maxTokens,
          ...config.extraBody,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) {
        console.error("[ai] provider refused:", res.status);
        if (res.status === 429 || res.status >= 500) continue;
        break;
      }
      const body = (await res.json()) as ChatResponse;
      usage.inputTokens += body.usage?.prompt_tokens ?? 0;
      usage.outputTokens += body.usage?.completion_tokens ?? 0;
      const parsed = schema.safeParse(extractJson(body.choices?.[0]?.message?.content ?? ""));
      if (parsed.success) return { status: "ok", data: parsed.data, usage };
      status = "invalid";
    } catch (err) {
      console.error("[ai] request failed:", (err as Error).name);
      break;
    }
  }
  return { status, usage };
}
