import { describe, expect, it } from "vitest";
import { extendMark, fitScale, lengthLabel, markLength, toImagePoint, zoomBy, type Mark } from "../image-marks";

const image = { width: 2000, height: 1000 };

describe("image marks", () => {
  it("fits the image by its tighter side", () => {
    expect(fitScale(image, { width: 1000, height: 1000 })).toBe(0.5);
    expect(fitScale(image, { width: 4000, height: 500 })).toBe(0.5);
  });

  it("zooms around the middle and centres the image once it fits again", () => {
    const limits = { min: 1, max: 3 };
    expect(zoomBy({ zoom: 2, pan: { x: 40, y: -20 } }, 1, limits)).toEqual({ zoom: 3, pan: { x: 60, y: -30 } });
    expect(zoomBy({ zoom: 3, pan: { x: 60, y: -30 } }, 1, limits)).toEqual({ zoom: 3, pan: { x: 60, y: -30 } });
    expect(zoomBy({ zoom: 1.5, pan: { x: 40, y: -20 } }, -1, limits)).toEqual({ zoom: 1, pan: { x: 0, y: 0 } });
  });

  it("finds the same image point at every zoom level", () => {
    const small = toImagePoint({ x: 350, y: 175 }, { left: 100, top: 50, width: 500, height: 250 }, image);
    const zoomed = toImagePoint({ x: 600, y: 300 }, { left: 100, top: 50, width: 1000, height: 500 }, image);
    expect(small).toEqual({ x: 1000, y: 500 });
    expect(zoomed).toEqual(small);
  });

  it("keeps points inside the image", () => {
    const rect = { left: 100, top: 50, width: 500, height: 250 };
    expect(toImagePoint({ x: 0, y: 999 }, rect, image)).toEqual({ x: 0, y: 1000 });
  });

  it("grows a pen line but only moves the end of a measurement", () => {
    const start = [{ x: 0, y: 0 }, { x: 1, y: 1 }];
    const pen: Mark = { kind: "pen", points: start };
    const measure: Mark = { kind: "measure", points: start };
    expect(extendMark(pen, { x: 3, y: 4 }).points).toHaveLength(3);
    expect(extendMark(measure, { x: 3, y: 4 }).points).toEqual([{ x: 0, y: 0 }, { x: 3, y: 4 }]);
    expect(markLength(extendMark(measure, { x: 3, y: 4 }))).toBe(5);
  });

  it("writes millimetres only when the scale is known", () => {
    expect(lengthLabel(123.6, null)).toBe("124 px");
    expect(lengthLabel(124, 0.075)).toBe("9,3 mm");
  });
});
