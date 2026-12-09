import { LONG, NAME, nameFromFile } from "../text/limits";
import type { Pattern, PatternMeta } from "./types";

/**
 * Pattern info fields in form order (SPEC §15.1). `oxs`: the OXS <properties> attribute it is written to — OXS has
 * only title (the pattern name), author, copyright and instructions; the rest stays in our own .xbird file.
 */
export const META_FIELDS: readonly { id: keyof PatternMeta; multiline?: boolean; oxs?: string; /** The longest it may be typed (B68 §12). */ max: number }[] = [
  { id: "designer", oxs: "author", max: NAME },
  { id: "copyright", oxs: "copyright", max: LONG },
  { id: "instructions", multiline: true, oxs: "instructions", max: LONG },
  { id: "publisher", max: NAME },
  { id: "source", max: NAME },
  { id: "sourceYear", max: NAME },
  { id: "sourceRef", max: NAME },
  { id: "mappedBy", max: NAME },
  { id: "mappedDate", max: NAME },
  { id: "notes", multiline: true, max: LONG },
];

/** Keeps known, non-empty string fields only. */
export function cleanMeta(raw: unknown): PatternMeta {
  const out: PatternMeta = {};
  if (!raw || typeof raw !== "object") return out;
  for (const { id } of META_FIELDS) {
    const v = (raw as Record<string, unknown>)[id];
    if (typeof v === "string" && v.trim()) out[id] = v;
  }
  return out;
}

/** A pattern's name as a file gives it (B68 §12): at most NAME; a longer one is cut and kept whole in the notes. */
export function nameImported(p: Pattern, raw: string): void {
  const { name, full } = nameFromFile(raw);
  p.name = name || p.name;
  if (full) p.meta.notes = [full, p.meta.notes].filter(Boolean).join("\n\n");
}
