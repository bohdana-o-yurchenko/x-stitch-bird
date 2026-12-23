import { beadShape } from "../catalog/beadShapes";
import { BEAD_CATALOGUES, THREAD_CATALOGUES } from "../catalog/catalog";
import type { ColorEntry } from "../color/colorEntry";
import { ENTRY_KINDS, entryKind, hasBeads, usesLineStyles } from "../entryKinds/registry";
import { specialDef, specialsOn } from "../specials/specials";
import { DEFAULT_LINE_INK } from "../symbols/lineInks";
import { isLineStyle } from "../symbols/lineStyles";
import { patternBeadBrands, patternBrands } from "./brands";
import { shortId } from "./createPattern";
import { findSameKey, freeLineInks, nextLine, nextSymbol } from "./keyEntries";
import type { PaletteSlot } from "./palette";
import { blendStrands, makeBlendColor, makeComboColor, resolveColor } from "./resolve";
import { swapPlacement, swapRefusal, type SwapRefusal } from "./swap";
import type { BlendPart, EntryKindId, KeyEntry, KeyIndex, Pattern, StitchTypeId } from "./types";

/*
 * What the key form edits (SPEC §8): the draft of an entry, what each choice changes in it, and the entry it makes.
 * Each `…Patch` is what to change in the draft.
 */

/** What the key-entry dialog edits (SPEC §8). */
export interface KeyDraft {
  t: EntryKindId;
  mode: "single" | "blend";
  thread: string;
  slots: { id: string | null; n: number }[];
  bead: string;
  n: number;
  st: StitchTypeId;
  sym: string;
  wraps: number;
  /** Backstitch and special stitches: the line's colour on the Symbols view and the PDF chart to print. */
  ink: string;
  /** Special stitches: which one (core/specials); "" — none chosen yet. */
  special: string;
}

/** Ids of the threads or beads the pattern offers (its brands' catalogues, then its own), in picker order. */
function offeredIds(p: Pattern, kind: "thread" | "bead"): { id: string; black: boolean }[] {
  const cats: Readonly<Record<string, readonly { id: string; hex: string; name: string }[]>> = kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES;
  const brands = kind === "thread" ? patternBrands(p) : patternBeadBrands(p);
  const isBlack = (e: { hex: string; name: string }) => e.hex.toUpperCase() === "#000000" || /^black$/i.test(e.name);
  const out: { id: string; black: boolean }[] = [];
  for (const b of brands) {
    for (const e of cats[b] ?? []) out.push({ id: e.id, black: isBlack(e) });
    for (const c of Object.values(p.customs)) if (c.kind === kind && c.brand === b) out.push({ id: c.id, black: isBlack(c) });
  }
  return out;
}

/** Default thread and bead for a new key entry: black if the pattern's brands have one, else the first available. */
function defaultMaterials(p: Pattern) {
  const threads = offeredIds(p, "thread"), beads = offeredIds(p, "bead");
  const first = threads.find((t) => t.black) ?? threads[0];
  const second = threads.find((t) => t.id !== first?.id);
  const bead = beads.find((b) => b.id === "bead:00557") ?? beads.find((b) => b.black) ?? beads[0];
  return { thread: first?.id ?? "", second: second?.id ?? null, bead: bead?.id ?? "" };
}

export function draftFor(p: Pattern, symbols: readonly string[], edit?: KeyIndex): KeyDraft {
  const def = defaultMaterials(p);
  const d: KeyDraft = {
    t: "thread", mode: "single", thread: def.thread, slots: [{ id: def.thread || null, n: 1 }, { id: def.second, n: 1 }],
    bead: def.bead, n: p.strands || 2, st: "full", sym: nextSymbol(p, symbols, edit), wraps: 2, ink: DEFAULT_LINE_INK, special: specialsOn(p)[0]?.id ?? "",
  };
  const e = edit ? p.key[edit] : null;
  if (!e) return d;
  const c = resolveColor(p, e.src);
  Object.assign(d, { t: e.t, sym: e.sym, n: e.n ?? d.n, st: e.st ?? "full", wraps: e.wraps ?? 2, ink: e.ink ?? DEFAULT_LINE_INK, special: e.special ?? d.special });
  if (e.t === "bead") d.bead = e.src;
  else if (e.t === "combo" && c?.thread && c.bead) Object.assign(d, { thread: c.thread.id, bead: c.bead.id });
  else if (c?.isBlend && c.parts) Object.assign(d, { mode: "blend", slots: c.parts.map((q) => ({ id: q.entry.id, n: q.n })) });
  else d.thread = e.src;
  if (e.t === "back" && !e.n) d.n = 1;
  if (e.t === "special" && !e.n) d.n = 2;
  return d;
}

/** A new entry with the selected entry's settings and the next free symbol in its kind. */
export function draftForDuplicate(p: Pattern, symbols: readonly string[], source: KeyIndex): KeyDraft {
  const entry = p.key[source];
  if (!entry) return draftFor(p, symbols);
  return { ...draftFor(p, symbols, source), sym: nextSymbol(p, symbols, undefined, entry.t, entry.ink) };
}

/** What the form is about: the entry edited (none: a new one), and whether it has stitches on the chart. */
export interface Edited {
  edit?: KeyIndex;
  used: boolean;
}

const entryBefore = (p: Pattern, { edit }: Edited): KeyEntry | null | undefined => (edit ? p.key[edit] : null);

/** The kinds the form offers: only those the pattern uses (SPEC §15.63), and always the draft's own; special stitches have a way of their own. */
export const offeredKinds = (t: EntryKindId, uses: { beads: boolean; knots: boolean; back: boolean }) =>
  ENTRY_KINDS.filter((k) => k.id === t || (k.id !== "special" && !(!uses.beads && (k.id === "combo" || k.id === "bead")) && !(!uses.knots && k.id === "knot") && !(!uses.back && k.id === "back")));

/** The stitch the draft has as kind `t`: only beads (plain or with floss) can sit on a grid point, and one there on the chart stays there. */
function stitchAs(p: Pattern, d: KeyDraft, t: EntryKindId, of: Edited): StitchTypeId {
  // on the chart, an entry becomes only a kind placed the same way (core/pattern/swap): a knot's bead is between cells
  const before = entryBefore(p, of);
  const onPoint = !!(before && of.used && swapPlacement(before) === "point");
  return onPoint && hasBeads(t) ? "point" : t !== "combo" && t !== "bead" && d.st === "point" ? "full" : d.st;
}

/** Why the entry can't become kind `t` (a special stitch: `special`, else the one it was), or null when it can. */
export function kindRefusal(p: Pattern, d: KeyDraft, t: EntryKindId, of: Edited, special = entryBefore(p, of)?.special): SwapRefusal | null {
  if (!entryBefore(p, of) || !of.used || !of.edit) return null;
  return swapRefusal(p, of.edit, { t, st: stitchAs(p, d, t, of), special: t === "special" ? special : undefined });
}

/**
 * The symbol (and for a line its colour) after the draft's kind changes: a new backstitch takes the next free style
 * and colour (`nextLine`), other kinds the next free character.
 */
export function draftSymbol(p: Pattern, symbols: readonly string[], d: KeyDraft, t: EntryKindId, edit?: KeyIndex): Pick<KeyDraft, "sym"> & Partial<Pick<KeyDraft, "ink">> {
  if (isLineStyle(d.sym) === usesLineStyles(t)) return { sym: d.sym };
  return usesLineStyles(t) ? nextLine(p, edit) : { sym: nextSymbol(p, symbols, edit, t) };
}

/** The draft becomes kind `t`: a new entry's strands (one for a backstitch, back to the pattern's after it), its symbol and stitch. */
export function kindPatch(p: Pattern, symbols: readonly string[], d: KeyDraft, t: EntryKindId, of: Edited): Partial<KeyDraft> {
  const n = !entryBefore(p, of) && entryKind(t).defaultStrands ? (t === "back" ? 1 : d.n === 1 && d.t === "back" ? p.strands || 2 : d.n) : d.n;
  return { t, n, ...draftSymbol(p, symbols, d, t, of.edit), st: stitchAs(p, d, t, of) };
}

/** A line colour chosen; `restyle`: the line takes the first style free in it (a new line whose style wasn't picked by hand). */
export const inkPatch = (p: Pattern, symbols: readonly string[], ink: string, restyle: boolean): Partial<KeyDraft> =>
  restyle ? { ink, sym: nextSymbol(p, symbols, undefined, "back", ink) } : { ink };

/** A symbol chosen; `recolour`: a line style comes in its first free colour (a new line whose colour wasn't picked by hand). */
export function symbolPatch(p: Pattern, d: KeyDraft, sym: string, recolour: boolean): Partial<KeyDraft> {
  const ink = usesLineStyles(d.t) && recolour ? freeLineInks(p, sym)[0] : undefined;
  return ink ? { sym, ink } : { sym };
}

const MAX_STRANDS = 6;
/** A blend: two or three threads, up to three strands of each. */
const MIN_BLEND = 2, MAX_BLEND = 3, MAX_BLEND_STRANDS = 3;

/** The draft is a blend of 2–3 threads (single-thread kinds only). */
export const usesBlend = (d: KeyDraft) => d.mode === "blend" && entryKind(d.t).fields.includes("blend");

/** One line of the colour list: what it holds, and its strands when it has them. */
export interface DraftLine {
  kind: "thread" | "bead";
  id: string | null;
  /** A blend's thread: which one, from 0. */
  slot?: number;
  /** Strands, and how many may be chosen; absent for beads. */
  strands?: { n: number; max: number };
  removable: boolean;
}

export function draftLines(d: KeyDraft): DraftLine[] {
  const floss: DraftLine = { kind: "thread", id: d.thread, strands: { n: d.n, max: MAX_STRANDS }, removable: false };
  const bead: DraftLine = { kind: "bead", id: d.bead, removable: false };
  if (d.t === "bead") return [bead];
  if (d.t === "combo") return [floss, bead];
  if (usesBlend(d)) return d.slots.map((sl, slot) => ({ kind: "thread", id: sl.id, slot, strands: { n: sl.n, max: MAX_BLEND_STRANDS }, removable: d.slots.length > MIN_BLEND }));
  return [floss];
}

const slotPatch = (d: KeyDraft, slot: number, patch: Partial<KeyDraft["slots"][number]>): Partial<KeyDraft> => ({ slots: d.slots.map((x, j) => (j === slot ? { ...x, ...patch } : x)) });

export const lineColourPatch = (d: KeyDraft, l: DraftLine, id: string): Partial<KeyDraft> =>
  l.slot !== undefined ? slotPatch(d, l.slot, { id }) : l.kind === "bead" ? { bead: id } : { thread: id };

export const lineStrandsPatch = (d: KeyDraft, l: DraftLine, n: number): Partial<KeyDraft> => (l.slot !== undefined ? slotPatch(d, l.slot, { n }) : { n });

export const withoutLinePatch = (d: KeyDraft, l: DraftLine): Partial<KeyDraft> => ({ slots: d.slots.filter((_, j) => j !== l.slot) });

export const canAddFloss = (d: KeyDraft) => usesBlend(d) && d.slots.length < MAX_BLEND;
export const addFlossPatch = (d: KeyDraft): Partial<KeyDraft> => ({ slots: [...d.slots, { id: null, n: 1 }] });

/** One floss or a blend; a blend starts with the floss there was. */
export const modePatch = (d: KeyDraft, mode: KeyDraft["mode"]): Partial<KeyDraft> =>
  mode === "blend" && d.mode === "single" && d.thread ? { mode, ...slotPatch(d, 0, { id: d.thread }) } : { mode };

/** Existing blend/combo id for the draft, a placeholder if it would be new, or null when incomplete. */
export function resolveDraftSource(p: Pattern, d: KeyDraft, create: boolean): string | null {
  // a special stitch needs one chosen
  if (d.t === "special" && !specialDef(p, d.special)) return null;
  if (d.t === "bead") return d.bead;
  if (d.t === "combo") {
    if (!d.thread || !d.bead) return null;
    let id = Object.keys(p.combos).find((k) => p.combos[k]!.thread === d.thread && p.combos[k]!.bead === d.bead);
    if (!id && create) p.combos[(id = shortId("combo"))] = { thread: d.thread, bead: d.bead };
    return id ?? "combo:new";
  }
  if (usesBlend(d)) {
    const ids = d.slots.map((s) => s.id);
    if (!ids.every(Boolean) || new Set(ids).size !== ids.length) return null;
    const sig = (parts: { id: string | null; n: number }[]) => parts.map((q) => `${q.id}×${q.n}`).sort().join("|");
    let id = Object.keys(p.blends).find((k) => sig(p.blends[k]!.parts) === sig(d.slots));
    if (!id && create) p.blends[(id = shortId("blend"))] = { parts: d.slots.map((s) => ({ id: s.id!, n: s.n })) as BlendPart[] };
    return id ?? "blend:new";
  }
  return d.thread;
}

/** Everything the entry needs is chosen. */
export const canSaveDraft = (p: Pattern, d: KeyDraft): boolean => !!resolveDraftSource(p, d, false);

export function draftEntry(d: KeyDraft, src: string): Omit<KeyEntry, "sym"> {
  const fields = entryKind(d.t).fields;
  return {
    t: d.t,
    src,
    n: d.t === "bead" ? undefined : usesBlend(d) ? null : d.n,
    st: fields.includes("stitchType") ? d.st : d.t === "bead" && d.st === "point" ? "point" : undefined,
    wraps: d.t === "knot" ? d.wraps : undefined,
    ink: usesLineStyles(d.t) ? d.ink : undefined,
    special: fields.includes("special") && d.special ? d.special : undefined,
  };
}

/** Colour for the dialog's preview, without adding anything to the pattern. */
export function draftColour(p: Pattern, d: KeyDraft): ColorEntry | undefined {
  const src = resolveDraftSource(p, d, false);
  if (!src) return undefined;
  if (src === "combo:new") return makeComboColor(p, "combo:preview", { thread: d.thread, bead: d.bead });
  if (src === "blend:new") return makeBlendColor(p, "blend:preview", { parts: d.slots.map((s) => ({ id: s.id!, n: s.n })) });
  return resolveColor(p, src);
}

/** What the dialog's preview draws: the draft in its colour (`draftColour`). */
export function draftSlot(p: Pattern, d: KeyDraft, colour: ColorEntry): PaletteSlot {
  const special = d.t === "special" ? specialDef(p, d.special) : undefined;
  return {
    hex: colour.hex, ink: colour.ink, sym: d.sym, t: d.t, st: d.st, ...(usesLineStyles(d.t) ? { lineInk: d.ink } : {}),
    ...(special ? { special } : {}),
    n: entryKind(d.t).fields.includes("strands") && !usesBlend(d) ? d.n : blendStrands(colour) || 1,
    bead: d.t === "combo" && colour.bead ? { hex: colour.bead.hex, ink: colour.bead.ink, shape: beadShape(colour.bead.series) } : d.t === "bead" ? { hex: colour.hex, ink: colour.ink, shape: beadShape(colour.series) } : undefined,
  };
}

/** Index of an identical existing entry (for the "add anyway" warning), or 0. */
export function duplicateOf(p: Pattern, d: KeyDraft, edit?: KeyIndex): KeyIndex {
  const src = resolveDraftSource(p, d, false);
  if (!src || src.endsWith(":new")) return 0;
  return findSameKey(p, draftEntry(d, src), edit);
}
