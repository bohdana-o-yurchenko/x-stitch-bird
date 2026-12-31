/*
 * How long a text a person types may be (B68 §12, decided 2026-12-09): three sizes, in one place.
 *
 * - In the field: the kit's TextField and PickField take NAME by default; every other text input says its own (I9).
 * - When stored: a cleaner cuts a **new write** to the same size. A value already stored, unchanged, is kept as it is
 *   (an older, longer one is never cut — RELEASING.md), and reading never cuts below a generous bound.
 * - Read from a file (.oxs, .xsd, a PDF): a name over NAME is cut, the full one kept in the pattern's notes.
 */

/** A colour's number, an article. */
export const CODE = 20;
/** Every name and short label: a pattern, a project, a preset, a brand, a series, a maker, a colour's name… */
export const NAME = 50;
/** Notes: a stash entry's, a project's, a day's, a check's, an admin's. */
export const NOTE = 200;
/** A pattern's copyright, notes and instructions (OXS files carry real instructions). */
export const LONG = 2000;

/** Reading what's stored never cuts below this: old data, saved under older limits, comes back whole. */
export const readBound = (max: number) => max * 4;

/** A write being cleaned: the record as it's stored now (none: a new one). */
export interface Writing {
  prev?: Record<string, unknown> | null;
}

/**
 * A text as stored, trimmed. A write (`write` given) is cut to `max` — unless it's the stored value of `key`,
 * unchanged; a read is kept whole up to `readBound(max)`.
 */
export function storedText(v: string, max: number, write?: Writing, key?: string): string {
  const t = v.trim();
  if (!write) return t.slice(0, readBound(max));
  const before = key ? write.prev?.[key] : undefined;
  return typeof before === "string" && before.trim() === t ? t.slice(0, readBound(max)) : t.slice(0, max);
}

/** A name read from a file: at most NAME; `full` when it was longer (to keep in the notes). */
export function nameFromFile(raw: string): { name: string; full?: string } {
  const t = raw.trim().replace(/\s+/g, " ");
  return t.length <= NAME ? { name: t } : { name: t.slice(0, NAME).trimEnd(), full: t };
}
