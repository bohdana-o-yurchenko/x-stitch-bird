import { pictureFormat } from "./pictures";

/*
 * What a shared file is (mobile plan 2.8): told by its bytes, as `readProgressFile` and `pictureFormat` already do —
 * Android's type for it is often missing or wrong, and the name can be anything.
 */
export type FileKind = "pattern" | "progress" | "picture" | "unknown";

const PATTERN_EXT = new Set(["oxs", "xsd", "xbird", "json"]);
const PROGRESS_EXT = new Set(["opgz", "pk_progress"]);

/** The kind of a file from its first bytes, its name and what is written in it. Pure. */
export function kindOf(head: Uint8Array, name: string, pictureFormatKnown: boolean): FileKind {
  if (pictureFormatKnown) return "picture";
  const at = (i: number, ...bytes: number[]) => bytes.every((x, k) => head[i + k] === x);
  // a chart PDF
  if (at(0, 0x25, 0x50, 0x44, 0x46)) return "pattern";
  // gzip: Хрестики's progress
  if (at(0, 0x1f, 0x8b)) return "progress";
  const ext = /\.([a-z0-9_]+)$/i.exec(name)?.[1]?.toLowerCase() ?? "";
  if (PROGRESS_EXT.has(ext)) return "progress";
  if (PATTERN_EXT.has(ext) || ext === "pdf") return "pattern";
  // no telling extension: what is written in it
  const text = new TextDecoder().decode(head.slice(0, 256)).trimStart();
  if (text.startsWith("{") && /"(xbird|stitchwork)"|"app"\s*:/.test(text)) return "pattern";
  if (text.startsWith("<") && /<chart[\s>]/.test(text)) return "pattern";
  return "unknown";
}

/** What a shared file is. A picture is by its bytes only here: a made-up `.png` of text is not one. */
export async function fileKind(file: File): Promise<FileKind> {
  const head = new Uint8Array(await file.slice(0, 256).arrayBuffer());
  const format = await pictureFormat(new Blob([head]));
  return kindOf(head, file.name, format !== null);
}
