import { looksLikePicture } from "./pictures";
const MIME: Record<string, string> = { xbird: "text/plain;charset=utf-8", json: "application/json", oxs: "application/xml", csv: "text/csv;charset=utf-8", png: "image/png", pdf: "application/pdf" };

/** Save `data` as a file through a normal browser download. CSV gets a BOM so Excel reads UTF-8 symbols. */
export function downloadFile(filename: string, data: string | Blob): void {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const blob = data instanceof Blob ? data : new Blob([ext === "csv" ? "﻿" + data : data], { type: MIME[ext] ?? "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Opens the file chooser; resolves with the picked file or null. */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}

/** A gzipped file's text (Хрестики's .opgz), unpacked by the browser. */
export const gunzipText = (f: Blob): Promise<string> => new Response(f.stream().pipeThrough(new DecompressionStream("gzip"))).text();

export const readText = async (f: File) => (await f.text()).replace(/^﻿/, "").trim();

export const isPatternFile = (f: File) => /\.(xbird|json|oxs|xml|xsd)$/i.test(f.name) || /json|xml/.test(f.type);
/** A picture: its type says so, or — when the system gave none (a .tif on some systems) — its extension. */
export const isImageFile = (f: File) => looksLikePicture(f);
/** A PDF — a reference too (SPEC §15.41), but never a picture to turn into a pattern. */
export const isPdfFile = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

/**
 * The picture in what was pasted (B54) — a screenshot, an image copied in another app or the browser — or null. Not
 * while typing in a field when there's text too (that's pasting the text): `typing` is whether focus is in one.
 */
export function pastedImage(data: DataTransfer | null, typing: boolean): File | null {
  if (!data || (typing && data.types.includes("text/plain"))) return null;
  const f = [...data.files].find(isImageFile);
  if (!f) return null;
  // a screenshot comes as "image.png" (or nameless): a name to know it by
  return f.name && f.name !== "image.png" ? f : new File([f], `pasted.${f.type.split("/")[1]?.replace("jpeg", "jpg") || "png"}`, { type: f.type });
}

/** Focus is where text is typed. */
export const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.matches("input, textarea, [role=combobox]") || t.isContentEditable);

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
