import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES } from "../images";
import { fitWithin, preparePhoto } from "../photo";

describe("fitWithin", () => {
  it("shrinks the longest side and keeps the proportions", () => {
    expect(fitWithin(3000, 4000, 2600)).toEqual({ width: 1950, height: 2600 });
    expect(fitWithin(800, 600, 2600)).toEqual({ width: 800, height: 600 });
  });
});

describe("preparePhoto", () => {
  it("sends a photo under the limit as it is", async () => {
    const file = new File(["x"], "a.jpg", { type: "image/jpeg" });
    expect(await preparePhoto(file)).toBe(file);
    expect(file.size).toBeLessThan(MAX_IMAGE_BYTES);
  });

  it("refuses other formats", async () => {
    await expect(preparePhoto(new File(["x"], "a.pdf", { type: "application/pdf" }))).rejects.toThrow("JPEG");
  });
});
