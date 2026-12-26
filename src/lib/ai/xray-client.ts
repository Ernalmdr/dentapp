import { xrayAnswer, XRAY_FINDING_TYPES, type Thresholds, type XrayAnswer } from "./xray";

// One request to an X-ray model. Our own small format, so an own model and a partner's service
// look the same to the app; a partner with another format gets a small service in between.
//
//   POST {XRAY_BASE_URL}/analyze?film=panoramic|periapical|bitewing   body: the film as JPEG
//   -> {"findings": [{"type": "caries", "tooth": 36, "box": [0.61, 0.52, 0.05, 0.09], "confidence": 0.91}]}
//
// `box` is left, top, width and height as shares of the film; `tooth` is the FDI number or null.

export interface XrayConfig {
  baseUrl: string;
  /** Empty for an own server without a key. */
  apiKey: string;
  /** Name and version of the model, kept with each result. */
  model: string;
  /** Lowest confidence shown per finding type; `npm run xray:eval` suggests them. */
  thresholds: Thresholds;
}

/** The X-ray model from the environment, or null while none is connected. Server only: holds the key. */
export function xrayConfigFromEnv(env: Record<string, string | undefined> = process.env): XrayConfig | null {
  const { XRAY_BASE_URL, XRAY_API_KEY, XRAY_MODEL, XRAY_THRESHOLDS } = env;
  if (!XRAY_BASE_URL || !XRAY_MODEL) return null;
  const thresholds = parseThresholds(XRAY_THRESHOLDS);
  if (!thresholds) {
    console.error("[xray] XRAY_THRESHOLDS is not valid; X-ray analysis stays off");
    return null;
  }
  return { baseUrl: XRAY_BASE_URL.replace(/\/+$/, ""), apiKey: XRAY_API_KEY ?? "", model: XRAY_MODEL, thresholds };
}

function parseThresholds(text: string | undefined): Thresholds | null {
  if (!text) return {};
  try {
    const entries = Object.entries(JSON.parse(text) as Record<string, unknown>);
    const valid = entries.every(([type, v]) => (XRAY_FINDING_TYPES as string[]).includes(type) && typeof v === "number" && v >= 0 && v <= 1);
    return valid ? (Object.fromEntries(entries) as Thresholds) : null;
  } catch {
    return null;
  }
}

/** `invalid`: the model answered in another format. `failed`: it did not answer. */
export type XrayResult = { status: "ok"; data: XrayAnswer } | { status: "invalid" | "failed" };

const TIMEOUT_MS = 40_000;

/** Never throws, and logs neither the film nor the answer. Not repeated by itself: a film may cost money each time. */
export async function analyzeFilm(config: XrayConfig, film: string, jpeg: Uint8Array<ArrayBuffer>): Promise<XrayResult> {
  try {
    const res = await fetch(`${config.baseUrl}/analyze?film=${film}`, {
      method: "POST",
      headers: { "content-type": "image/jpeg", ...(config.apiKey && { authorization: `Bearer ${config.apiKey}` }) },
      body: jpeg,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error("[xray] model refused:", res.status);
      return { status: "failed" };
    }
    const parsed = xrayAnswer.safeParse(await res.json().catch(() => null));
    return parsed.success ? { status: "ok", data: parsed.data } : { status: "invalid" };
  } catch (err) {
    console.error("[xray] request failed:", (err as Error).name);
    return { status: "failed" };
  }
}
