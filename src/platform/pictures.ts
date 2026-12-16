/*
 * Pictures people bring in (photos, scans, screenshots) — the one place that knows which formats exist and which a
 * browser can show (quick wins QW3). Everything that takes a picture from a file asks `decodablePicture` first and
 * keeps what it returns: a picture every browser shows. PNG, JPEG, GIF, WebP, AVIF, BMP and SVG pass as they are.
 * TIFF and HEIC are turned into a PNG here — by the browser when it can read them (Safari) — so a reference made on
 * a Mac still shows in Chrome on another device. Where the browser can't, a TIFF is read by our own decoder
 * (`./tiff`, a library behind our own API — docs/archive/quick-wins-plan.md); HEIC there is said to be unreadable.
 */

export type PictureFormat = "png" | "jpeg" | "gif" | "webp" | "avif" | "bmp" | "svg" | "tiff" | "heic";

/** Formats every browser the app supports shows as they are. */
const EVERYWHERE: ReadonlySet<PictureFormat> = new Set(["png", "jpeg", "gif", "webp", "avif", "bmp", "svg"]);

/** How each format is said to the person. */
export const FORMAT_NAMES: Record<PictureFormat, string> = { png: "PNG", jpeg: "JPEG", gif: "GIF", webp: "WebP", avif: "AVIF", bmp: "BMP", svg: "SVG", tiff: "TIFF", heic: "HEIC" };

const BY_EXTENSION: Record<string, PictureFormat> = {
  png: "png", jpg: "jpeg", jpeg: "jpeg", jfif: "jpeg", gif: "gif", webp: "webp", avif: "avif", bmp: "bmp", svg: "svg",
  tif: "tiff", tiff: "tiff", heic: "heic", heif: "heic",
};

/** For file pickers: every picture the app takes (`image/*` alone hides .tif / .heic in some systems' pickers). */
export const PICTURE_ACCEPT = "image/*," + Object.keys(BY_EXTENSION).map((e) => `.${e}`).join(",");

/** The format by the file's name, when it has a picture's extension. */
export function formatByName(name: string | undefined): PictureFormat | null {
  const ext = /\.([a-z0-9]+)$/i.exec(name ?? "")?.[1]?.toLowerCase();
  return (ext && BY_EXTENSION[ext]) || null;
}

/** The format by the file's first bytes (its name and type can be missing or wrong). */
export function formatByBytes(b: Uint8Array): PictureFormat | null {
  const at = (i: number, ...bytes: number[]) => bytes.every((x, k) => b[i + k] === x);
  const ascii = (i: number, s: string) => at(i, ...[...s].map((c) => c.charCodeAt(0)));
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return "png";
  if (at(0, 0xff, 0xd8, 0xff)) return "jpeg";
  if (ascii(0, "GIF8")) return "gif";
  if (ascii(0, "RIFF") && ascii(8, "WEBP")) return "webp";
  if (ascii(0, "BM")) return "bmp";
  if (at(0, 0x49, 0x49, 0x2a, 0x00) || at(0, 0x4d, 0x4d, 0x00, 0x2a)) return "tiff";
  if (ascii(4, "ftyp")) {
    const brand = String.fromCharCode(...b.slice(8, 12));
    if (/^avi[fs]$/.test(brand)) return "avif";
    if (/^(heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/.test(brand)) return "heic";
  }
  const head = new TextDecoder().decode(b.slice(0, 256)).trimStart();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) return "svg";
  return null;
}

/** The picture's format: its bytes first, then its name. Null: not a picture the app knows. */
export async function pictureFormat(file: Blob & { name?: string }): Promise<PictureFormat | null> {
  const bytes = new Uint8Array(await file.slice(0, 256).arrayBuffer());
  return formatByBytes(bytes) ?? formatByName(file.name);
}

/** Whether a file looks like a picture (its type, or — when the system gave none — its extension). */
export const looksLikePicture = (f: { type: string; name?: string }) => f.type.startsWith("image/") || (!f.type && !!formatByName(f.name));

/** The picture can't be read in this browser: `format` says which it was (null: not a picture at all). */
export class PictureFormatError extends Error {
  constructor(readonly format: PictureFormat | null) {
    super(format ? `can't read ${format} here` : "not a picture");
  }
}

const toPng = (c: HTMLCanvasElement) => new Promise<Blob | null>((resolve) => c.toBlob((b) => resolve(b), "image/png"));

/** A TIFF this browser can't read, by our own decoder, as a PNG — or null when it can't be read either. */
async function tiffAsPng(file: Blob): Promise<Blob | null> {
  if (typeof document === "undefined") return null;
  try {
    const { decodeTiff } = await import("./tiff");
    const p = await decodeTiff(await file.arrayBuffer());
    const c = document.createElement("canvas");
    c.width = p.width;
    c.height = p.height;
    c.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(p.rgba), p.width, p.height), 0, 0);
    return await toPng(c);
  } catch {
    return null;
  }
}

/** The picture as a PNG, drawn by this browser — or null when it can't read it. */
async function redrawn(file: Blob): Promise<Blob | null> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") return null;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return null;
  const c = document.createElement("canvas");
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext("2d")!.drawImage(bmp, 0, 0);
  bmp.close();
  return toPng(c);
}

/**
 * A picture every browser shows, from what the person brought: the file itself for the usual formats; TIFF and HEIC
 * turned into a PNG (named as before, `.png`). Throws `PictureFormatError` when it can't be read here.
 */
export async function decodablePicture<T extends Blob & { name?: string }>(file: T): Promise<T | File> {
  const format = await pictureFormat(file);
  if (!format) throw new PictureFormatError(null);
  if (EVERYWHERE.has(format)) return file;
  const png = (await redrawn(file)) ?? (format === "tiff" ? await tiffAsPng(file) : null);
  if (!png) throw new PictureFormatError(format);
  const name = (file.name ?? "picture").replace(/\.[^.]+$/, "") + ".png";
  return new File([png], name, { type: "image/png" });
}
