/*
 * TIFF pictures (quick wins QW3): read by the `utif2` library (MIT) — the only file that knows it, loaded only when a
 * TIFF comes in. The app asks for pixels in its own shape; another decoder replaces this file alone, and must pass
 * tiff.test.ts. Its first page with a picture is taken (a scan's other pages, thumbnails: left out).
 */

export interface DecodedPicture {
  width: number;
  height: number;
  /** RGBA, 8 bits each, row by row. */
  rgba: Uint8ClampedArray;
}

type Utif = typeof import("utif2");

/** The TIFF's first picture, as pixels. Throws when there's none it can read. */
export async function decodeTiff(bytes: ArrayBuffer): Promise<DecodedPicture> {
  const mod = (await import("utif2")) as Utif & { default?: Utif };
  const UTIF = mod.default ?? mod;
  for (const ifd of UTIF.decode(bytes)) {
    UTIF.decodeImage(bytes, ifd);
    if (!ifd.width || !ifd.height) continue;
    const rgba = UTIF.toRGBA8(ifd);
    return { width: ifd.width, height: ifd.height, rgba: new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength) };
  }
  throw new Error("no picture in this TIFF");
}
