import { expect, it } from "vitest";
import sharp from "sharp";
import { prepareFilm } from "../film";

it("sends an upright, smaller film without the file's own data", async () => {
  const film = await sharp({ create: { width: 3000, height: 1000, channels: 3, background: "gray" } })
    .withExif({ IFD0: { ImageDescription: "AYSE YILMAZ" } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  expect(film.includes("AYSE YILMAZ")).toBe(true);

  const sent = Buffer.from(await prepareFilm(film));
  expect(sent.includes("AYSE YILMAZ")).toBe(false);
  // Orientation 6 is a quarter turn, as the browser shows it too.
  expect(await sharp(sent).metadata()).toMatchObject({ format: "jpeg", width: 683, height: 2048 });
});
