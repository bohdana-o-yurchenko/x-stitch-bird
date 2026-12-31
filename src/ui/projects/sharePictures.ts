/* The pictures a picture to share is drawn with: read here, drawn by render/share. */

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { projectPhotoUrl } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import type { Pic } from "@/render/share/types";
import type { ShareData } from "./Share";

/** Loads a picture for the canvas without tainting it (a data:, blob: or same-origin link; others are left out). */
async function bitmap(src: string | null): Promise<ImageBitmap | null> {
  if (!src) return null;
  try {
    const res = await fetch(src);
    return await createImageBitmap(await res.blob());
  } catch {
    // a picture that can't be read is left out of the share picture
    return null;
  }
}

/** The finished projects' pictures (three at most, of the first eight): the kits' photos, or the patterns' previews. */
async function finishedPictures(d: Extract<ShareData, { kind: "year" }>): Promise<Pic[]> {
  const out: Pic[] = [];
  for (const p of d.stats.finished.slice(0, 8)) {
    if (out.length === 3) break;
    const pattern = p.patternId ? d.patterns?.find((x) => x.id === p.patternId) : undefined;
    const photo = !!p.image;
    const src = p.image ? await projectPhotoUrl(p.image) : pattern ? await d.lib.previewUrl(pattern) : null;
    const b = await bitmap(src);
    if (b) out.push({ b, photo });
  }
  return out;
}

/** A project's picture: the kit's photo, or the pattern's preview. */
async function pictureOf(p: Project, lib: Library, patterns: PatternSummary[] | null): Promise<Pic | null> {
  const pattern = p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined;
  const src = p.image ? await projectPhotoUrl(p.image) : pattern ? await lib.previewUrl(pattern) : null;
  const b = await bitmap(src);
  return b ? { b, photo: !!p.image, id: p.id } : null;
}

/** The month's projects' pictures (each day shows its first): those stitched most, and the finished. */
async function monthPictures(d: Extract<ShareData, { kind: "month" }>): Promise<Pic[]> {
  const ids = new Set<string>();
  const list = [...d.stats.projects.map((x) => x.project), ...d.stats.finished].filter((p) => !ids.has(p.id) && ids.add(p.id)).slice(0, 24);
  return (await Promise.all(list.map((p) => pictureOf(p, d.lib, d.patterns)))).filter((x): x is Pic => !!x);
}

/** Those of one picture to share. */
export function sharePictures(d: ShareData): Promise<Pic[]> {
  return d.kind === "year" ? finishedPictures(d) : d.kind === "month" ? monthPictures(d) : bitmap(d.picture).then((b) => (b ? [{ b, photo: d.photo }] : []));
}
