import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { completeJson, extractJson, type AiConfig } from "../chat";
import { aiConfigFromEnv } from "../config";

const config: AiConfig = { baseUrl: "https://ai.test/v1", apiKey: "k", model: "m", extraBody: { temperature: 0 } };
const request = { system: "s", user: "u", schema: z.object({ a: z.number() }), maxTokens: 10 };
const reply = (content: string) => Response.json({ choices: [{ message: { content } }], usage: { prompt_tokens: 7, completion_tokens: 3 } });

const answers = (...responses: (Response | Error)[]) => {
  const mock = vi.fn(async () => {
    const next = responses.shift()!;
    if (next instanceof Error) throw next;
    return next;
  });
  vi.stubGlobal("fetch", mock);
  vi.spyOn(console, "error").mockImplementation(() => {});
  return mock;
};
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("extractJson", () => {
  it("finds the object inside thinking and code fences", () => {
    expect(extractJson('<think>{"a":0}</think>\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson("üzgünüm")).toBeUndefined();
    expect(extractJson('{"a":')).toBeUndefined();
  });
});

describe("completeJson", () => {
  it("sends the provider's own fields and returns the checked answer", async () => {
    const mock = answers(reply('{"a":1}'));
    expect(await completeJson(config, request)).toEqual({ status: "ok", data: { a: 1 }, usage: { inputTokens: 7, outputTokens: 3 } });
    const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://ai.test/v1/chat/completions");
    expect(JSON.parse(init.body as string)).toMatchObject({ model: "m", temperature: 0, max_tokens: 10 });
  });

  it("asks once more after an unusable answer and counts the tokens of both", async () => {
    answers(reply("bilmiyorum"), reply('{"a":2}'));
    expect(await completeJson(config, request)).toMatchObject({ status: "ok", usage: { inputTokens: 14, outputTokens: 6 } });
    const mock = answers(reply("x"), reply('{"a":"iki"}'), reply('{"a":3}'));
    expect(await completeJson(config, request)).toMatchObject({ status: "invalid" });
    expect(mock).toHaveBeenCalledTimes(2);
  });

  it("retries a busy provider but not a refused key or a lost connection", async () => {
    answers(new Response("", { status: 503 }), reply('{"a":1}'));
    expect(await completeJson(config, request)).toMatchObject({ status: "ok" });
    const refused = answers(new Response("", { status: 401 }), reply('{"a":1}'));
    expect(await completeJson(config, request)).toMatchObject({ status: "failed" });
    expect(refused).toHaveBeenCalledTimes(1);
    answers(new Error("timeout"), reply('{"a":1}'));
    expect(await completeJson(config, request)).toMatchObject({ status: "failed" });
  });
});

describe("aiConfigFromEnv", () => {
  it("is off without an address and a model, or with broken extra fields", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(aiConfigFromEnv({ AI_API_KEY: "k" })).toBeNull();
    expect(aiConfigFromEnv({ AI_BASE_URL: "https://x/v1", AI_MODEL: "m", AI_EXTRA_BODY: "{" })).toBeNull();
    expect(aiConfigFromEnv({ AI_BASE_URL: "https://x/v1/", AI_MODEL: "m" })).toEqual({ baseUrl: "https://x/v1", apiKey: "", model: "m", extraBody: { temperature: 0 } });
  });
});
