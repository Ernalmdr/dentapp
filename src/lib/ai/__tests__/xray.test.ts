import { afterEach, describe, expect, it, vi } from "vitest";
import { checkXray, compareWithChart, filmTypeOf, overlap, type Box, type XrayAnswer } from "../xray";
import { analyzeFilm, xrayConfigFromEnv } from "../xray-client";

const finding = (over: Partial<XrayAnswer["findings"][number]> = {}) => ({ type: "caries" as const, tooth: 36, box: [0.7, 0.6, 0.05, 0.1] as Box, confidence: 0.9, ...over });
const check = (...findings: XrayAnswer["findings"]) => checkXray({ findings }, "Panoramik");

describe("checkXray", () => {
  it("leaves out unsure findings, with a threshold per type", () => {
    const unsure = finding({ confidence: 0.4 });
    expect(check(unsure)).toEqual([]);
    expect(checkXray({ findings: [unsure] }, "Panoramik", { caries: 0.3 })).toHaveLength(1);
  });

  it("keeps the surest of repeated boxes, and other types in the same place", () => {
    const result = check(finding({ confidence: 0.7 }), finding({ box: [0.705, 0.6, 0.05, 0.1] }), finding({ type: "filling", confidence: 0.6 }));
    expect(result.map((f) => [f.type, f.confidence])).toEqual([["caries", 0.9], ["filling", 0.6]]);
  });

  it("cuts boxes at the film's edge and drops the ones outside", () => {
    expect(check(finding({ tooth: 38, box: [0.95, 0.5, 0.1, 0.1] }))[0].box[2]).toBeCloseTo(0.05);
    expect(check(finding({ box: [1.2, 0.5, 0.1, 0.1] }))).toEqual([]);
  });

  it("removes a tooth number that cannot be right but keeps the finding", () => {
    expect(check(finding({ tooth: 49 }))[0].tooth).toBeNull();
    // 46 is on the patient's right, so on the left of a panoramic film.
    expect(check(finding({ tooth: 46 }))[0].tooth).toBeNull();
    expect(check(finding({ tooth: 36 }))[0].tooth).toBe(36);
    expect(checkXray({ findings: [finding({ tooth: 46 })] }, "Periapikal")[0].tooth).toBe(46);
  });
});

it("measures how much two boxes overlap", () => {
  expect(overlap([0, 0, 0.2, 0.2], [0, 0, 0.2, 0.2])).toBeCloseTo(1);
  expect(overlap([0, 0, 0.2, 0.2], [0.1, 0, 0.2, 0.2])).toBeCloseTo(1 / 3);
  expect(overlap([0, 0, 0.2, 0.2], [0.5, 0.5, 0.2, 0.2])).toBe(0);
});

it("compares a finding with the tooth chart", () => {
  const chart = [{ toothNo: 36, finding: "Çürük" as const }, { toothNo: 46, finding: "Eksik" as const }, { toothNo: 11, finding: "Eksik" as const, removedAt: "2026-01-01" }];
  expect(compareWithChart({ type: "caries", tooth: 36 }, chart)).toBe("known");
  expect(compareWithChart({ type: "caries", tooth: 46 }, chart)).toBe("conflict");
  // A bridge puts a crown where a tooth is missing.
  expect(compareWithChart({ type: "crown", tooth: 46 }, chart)).toBe("new");
  expect(compareWithChart({ type: "caries", tooth: 11 }, chart)).toBe("new");
  expect(compareWithChart({ type: "caries", tooth: null }, chart)).toBe("new");
});

it("asks only about films, not photos or 3D scans", () => {
  expect(filmTypeOf("Panoramik")).toBe("panoramic");
  expect(filmTypeOf("Ağız İçi Fotoğraf")).toBeNull();
  expect(filmTypeOf("CBCT (3D)")).toBeNull();
});

describe("xray client", () => {
  afterEach(() => vi.unstubAllGlobals());
  const config = { baseUrl: "https://xray.test", apiKey: "k", model: "m", thresholds: {} };
  const answerWith = (res: () => Response) => {
    const fetchMock = vi.fn(async () => res());
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };

  it("stays off without a model or with unusable thresholds", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const env = { XRAY_BASE_URL: "https://xray.test/", XRAY_MODEL: "m" };
    expect(xrayConfigFromEnv({})).toBeNull();
    expect(xrayConfigFromEnv({ ...env, XRAY_THRESHOLDS: '{"caries":0.6}' })).toEqual({ baseUrl: "https://xray.test", apiKey: "", model: "m", thresholds: { caries: 0.6 } });
    expect(xrayConfigFromEnv({ ...env, XRAY_THRESHOLDS: '{"curuk":0.6}' })).toBeNull();
  });

  it("sends the film once and reads the findings", async () => {
    const fetchMock = answerWith(() => Response.json({ findings: [finding()] }));
    expect(await analyzeFilm(config, "panoramic", new Uint8Array([1]))).toEqual({ status: "ok", data: { findings: [finding()] } });
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith("https://xray.test/analyze?film=panoramic", expect.objectContaining({ method: "POST" }));
  });

  it("tells an unusable answer from none", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    answerWith(() => Response.json({ findings: [{ type: "kanser" }] }));
    expect((await analyzeFilm(config, "panoramic", new Uint8Array([1]))).status).toBe("invalid");
    answerWith(() => new Response("", { status: 503 }));
    expect((await analyzeFilm(config, "panoramic", new Uint8Array([1]))).status).toBe("failed");
  });
});
