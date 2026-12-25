import { expect, it } from "vitest";
import type { Box } from "../xray";
import { bestThreshold, scoreAt, type MarkedFilm } from "../xray-metrics";

const at = (x: number): Box => [x, 0.5, 0.1, 0.1];
const films: MarkedFilm[] = [
  {
    expected: [{ type: "caries", tooth: 46, box: at(0.1) }, { type: "caries", tooth: 36, box: at(0.7) }],
    found: [
      { type: "caries", tooth: 46, box: at(0.1), confidence: 0.9 },
      { type: "caries", tooth: 46, box: at(0.11), confidence: 0.8 }, // the same place again
      { type: "caries", tooth: 37, box: at(0.71), confidence: 0.6 },
      { type: "caries", tooth: 11, box: at(0.4), confidence: 0.3 },
    ],
  },
];

it("counts each marked finding once and checks the tooth number", () => {
  const score = scoreAt(films, "caries", 0.5);
  expect(score.precision).toBeCloseTo(2 / 3);
  expect(score.recall).toBe(1);
  expect(score.tooth).toBe(0.5);
});

it("picks the threshold that leaves out the wrong findings", () => {
  expect(bestThreshold(films, "caries")).toMatchObject({ threshold: 0.5, recall: 1 });
  expect(bestThreshold(films, "implant")).toBeNull();
});
