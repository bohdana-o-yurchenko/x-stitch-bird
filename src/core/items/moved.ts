import { CUSTOM_SERIES } from "../catalog/catalog";
import type { CustomColor, SpecialDef } from "../pattern/types";
import { cleanPreset, type UsesPreset } from "../presets/presets";
import { CHECK_KINDS, MAX_APP_NAME, MAX_NOTE, type CheckRun, type Marks } from "../readerCheck/types";
import { cleanSpecialDef } from "../specials/specials";
import { validTipState, type TipState } from "../tips/tips";
import { CODE, NAME, readBound, storedText, type Writing } from "../text/limits";
import { fields, keepUnknown } from "./unknown";

/*
 * The kinds that had tables of their own before the records (B68 016): one's own floss and beads (`threads`), special
 * stitches, presets, reader checks, the tips' state. As records they keep the shapes those tables stored, so the old
 * routes answer the same (src/server/__contracts__).
 */

const HEX = /^#[0-9A-Fa-f]{6}$/;
const OWN_COLOUR_FIELDS = fields("id", "kind", "brand", "code", "name", "hex", "series");

/** One's own floss or bead, as `threads` kept it: brand and code trimmed, the hex in capitals, no series or "Custom": none. */
export function cleanOwnColour(kind: "thread" | "bead") {
  return (v: unknown, write?: Writing): CustomColor | null => {
    const c = v as Partial<Record<keyof CustomColor, unknown>> | null;
    if (!c || typeof c !== "object" || typeof c.id !== "string" || !/^custom:[\w:.~-]{1,120}$/.test(c.id) || c.kind !== kind) return null;
    const text = (x: unknown, max: number, key: string) => (typeof x === "string" && x.length <= readBound(max) * 3 ? storedText(x, max, write, key) : null);
    const brand = text(c.brand, NAME, "brand"), code = text(c.code, CODE, "code");
    const name = typeof c.name === "string" && c.name.length <= readBound(NAME) * 3 ? (write ? storedText(c.name, NAME, write, "name") : c.name) : null;
    const series = c.series === undefined || c.series === null ? "" : text(c.series, NAME, "series");
    if (!brand || !code || name === null || series === null || typeof c.hex !== "string" || !HEX.test(c.hex)) return null;
    const out: CustomColor = { id: c.id, kind, brand, code, name, hex: c.hex.toUpperCase(), ...(series && series !== CUSTOM_SERIES ? { series } : {}) };
    return keepUnknown(c, out, OWN_COLOUR_FIELDS);
  };
}

/** One's own special stitch, as `user_specials` kept it. */
export const cleanOwnSpecial = (v: unknown): SpecialDef | null => {
  const d = cleanSpecialDef(v);
  return d && d.id.startsWith("own:") && d.name ? keepUnknown(v, d, fields("id", "name", "w", "h", "lines")) : null;
};

/** A preset of one's own, as `user_presets` kept it. */
export const cleanOwnPreset = (v: unknown): UsesPreset | null => {
  const p = cleanPreset(v);
  return p && keepUnknown(v, p, fields("id", "name", "uses"));
};

/** A reader check as `reader_checks` kept it (its time was the row's; a record keeps its own `updated`). */
export type CheckRecord = Omit<CheckRun, "updated"> & { updated?: number };
const validMarks = (v: unknown): v is Marks =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length <= 200 &&
  Object.entries(v).every(([k, m]) => k.length <= 60 && !!m && typeof m === "object" && (m.v === "ok" || m.v === "issue") && (m.note === undefined || (typeof m.note === "string" && m.note.length <= MAX_NOTE)) && Object.keys(m).every((f) => f === "v" || f === "note"));
export function cleanCheck(v: unknown): CheckRecord | null {
  const c = v as Partial<CheckRun> | null;
  if (!c || typeof c !== "object" || typeof c.id !== "string" || !/^[a-z0-9-]{1,40}$/i.test(c.id) || !CHECK_KINDS.includes(c.kind!) || typeof c.app !== "string" || c.app.length > MAX_APP_NAME || !validMarks(c.marks)) return null;
  const updated = typeof c.updated === "number" && Number.isFinite(c.updated) && c.updated > 0 ? { updated: Math.round(c.updated) } : {};
  return keepUnknown(c, { id: c.id, kind: c.kind!, app: c.app.trim(), marks: c.marks, ...updated }, fields("id", "kind", "app", "marks", "updated"));
}

/** The tips' state: one record, `tips`. */
export const TIPS_ID = "tips";
export type TipsRecord = TipState & { id: typeof TIPS_ID };
export function cleanTips(v: unknown): TipsRecord | null {
  const r = v as (TipState & { id?: unknown }) | null;
  if (!r || typeof r !== "object" || r.id !== TIPS_ID) return null;
  const { id: _, ...state } = r;
  void _;
  return validTipState(state) ? keepUnknown<TipsRecord>(r, { ...(state as TipState), id: TIPS_ID }, fields("id", "v", "since", "day", "off", "offAt", "shown", "used")) : null;
}
