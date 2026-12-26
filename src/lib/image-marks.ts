// Drawings and measurements on a patient image. All points are in pixels of the
// original image, so they stay in place at every zoom level and screen size.

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export type MarkKind = "pen" | "measure";

export interface Mark {
  kind: MarkKind;
  /** A free line for "pen"; start and end for "measure". */
  points: Point[];
}

/** How many screen pixels one image pixel takes when the whole image fits in the box. */
export function fitScale(image: Size, box: Size): number {
  return Math.min(box.width / image.width, box.height / image.height);
}

/** Zooms by one step. The point in the middle stays there; once the whole image fits, it is centred again. */
export function zoomBy<V extends { zoom: number; pan: Point }>(view: V, step: number, limits: { min: number; max: number }): V {
  const zoom = Math.min(limits.max, Math.max(limits.min, view.zoom + step));
  if (zoom <= 1) return { ...view, zoom, pan: { x: 0, y: 0 } };
  const ratio = zoom / view.zoom;
  return { ...view, zoom, pan: { x: view.pan.x * ratio, y: view.pan.y * ratio } };
}

/** The image point under the cursor, kept inside the image. `rect` is where the image is on screen. */
export function toImagePoint(client: Point, rect: Size & { left: number; top: number }, image: Size): Point {
  const inside = (value: number, max: number) => Math.min(max, Math.max(0, value));
  return {
    x: inside(((client.x - rect.left) / rect.width) * image.width, image.width),
    y: inside(((client.y - rect.top) / rect.height) * image.height, image.height),
  };
}

/** Adds the pointer's new position: a pen line grows, a measurement moves its end. */
export function extendMark(mark: Mark, point: Point): Mark {
  return { ...mark, points: mark.kind === "pen" ? [...mark.points, point] : [mark.points[0], point] };
}

export function markLength({ points }: Mark): number {
  const [start, end] = [points[0], points[points.length - 1]];
  return Math.hypot(end.x - start.x, end.y - start.y);
}

/** "9,3 mm" once the image has a scale, "124 px" before that. */
export function lengthLabel(pixels: number, mmPerPixel: number | null): string {
  if (mmPerPixel === null) return `${Math.round(pixels)} px`;
  return `${(pixels * mmPerPixel).toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mm`;
}
