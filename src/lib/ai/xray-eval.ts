import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { prepareFilm } from "./film";
import { DEFAULT_THRESHOLD, XRAY_FINDINGS, XRAY_FINDING_TYPES, checkXray } from "./xray";
import { analyzeFilm, xrayConfigFromEnv } from "./xray-client";
import { bestThreshold, scoreAt, type MarkedFilm } from "./xray-metrics";

// Measures an X-ray model on films a dentist marked: `npm run xray:eval -- <folder>` with XRAY_BASE_URL,
// XRAY_API_KEY and XRAY_MODEL set. The folder holds the films and labels.json:
//   [{"file": "1.jpg", "type": "Panoramik", "findings": [{"type": "caries", "tooth": 36, "box": [0.61, 0.52, 0.05, 0.09]}]}]
// Use films the model was not trained on, and only ones that may be sent to it.

const FILM_NAMES = { Panoramik: "panoramic", Periapikal: "periapical", Bitewing: "bitewing" } as const;
const labels = z.array(
  z.object({
    file: z.string(),
    type: z.enum(["Panoramik", "Periapikal", "Bitewing"]),
    findings: z.array(
      z.object({
        type: z.enum(XRAY_FINDING_TYPES),
        tooth: z.number().int().nullish(),
        box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
      }),
    ),
  }),
);

const percent = (share: number | null) => (share === null ? "-" : `${Math.round(share * 100)}%`);

async function main() {
  const config = xrayConfigFromEnv();
  const folder = process.argv[2];
  if (!config || !folder) throw new Error("Set XRAY_BASE_URL and XRAY_MODEL, and give the folder with labels.json.");
  const marked = labels.parse(JSON.parse(await readFile(join(folder, "labels.json"), "utf8")));

  const everything = Object.fromEntries(XRAY_FINDING_TYPES.map((type) => [type, 0]));
  const films: MarkedFilm[] = [];
  const times: number[] = [];
  for (const { file, type, findings } of marked) {
    const jpeg = await prepareFilm(await readFile(join(folder, file)));
    const start = performance.now();
    const answer = await analyzeFilm(config, FILM_NAMES[type], jpeg);
    times.push(performance.now() - start);
    if (answer.status !== "ok") console.log(`${file}: ${answer.status}`);
    // The app's own checks run too, but without a threshold: finding the best one is the point here.
    films.push({ expected: findings, found: answer.status === "ok" ? checkXray(answer.data, type, everything) : [] });
  }

  console.log(`Model: ${config.model}, ${films.length} films, median ${Math.round(times.sort((a, b) => a - b)[times.length >> 1] ?? 0)} ms`);
  const suggested: Record<string, number> = {};
  for (const type of XRAY_FINDING_TYPES) {
    const best = bestThreshold(films, type);
    if (!best) continue;
    if (best.f1 > 0) suggested[type] = best.threshold;
    const now = scoreAt(films, type, config.thresholds[type] ?? DEFAULT_THRESHOLD);
    console.log(
      `${XRAY_FINDINGS[type].label}: now ${percent(now.precision)} right, ${percent(now.recall)} found, tooth ${percent(now.tooth)}` +
        ` | best at ${best.threshold}: ${percent(best.precision)} right, ${percent(best.recall)} found`,
    );
  }
  console.log(`XRAY_THRESHOLDS=${JSON.stringify(suggested)}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
