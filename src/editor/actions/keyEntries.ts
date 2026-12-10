import type { ColorEntry } from "@/core/color/colorEntry";
import { computeUsage, entryCount, partialCount } from "@/core/calculator/usage";
import { entryKind, usesLineStyles } from "@/core/entryKinds/registry";
import { LAYERS } from "@/core/layers/registry";
import { addEntry, cleanEntry, keepEntryFields, findSameKey, nextLine, nextSymbol, sameSymbol } from "@/core/pattern/keyEntries";
import { makeBlendColor, makeComboColor, resolveColor, invalidateColors } from "@/core/pattern/resolve";
import { shortId } from "@/core/pattern/createPattern";
import { DEFAULT_LINE_INK } from "@/core/symbols/lineInks";
import { isLineStyle } from "@/core/symbols/lineStyles";
import type { BlendPart, CustomColor, EntryKindId, KeyEntry, KeyIndex, StitchTypeId } from "@/core/pattern/types";
import type { Editor } from "../createEditor";
import { BEAD_CATALOGUES, THREAD_CATALOGUES } from "@/core/catalog/catalog";
import { patternBeadBrands, patternBrands } from "@/core/pattern/brands";
import type { Pattern } from "@/core/pattern/types";
import { specialDef, specialsOn } from "@/core/specials/specials";
import { moveCells, retargetSpecials, swapPlacement, swapRefusal, type SwapRefusal } from "@/core/pattern/swap";

/** What the key form says when an entry on the chart can't become what was asked. */
export const SWAP_REFUSED: Record<SwapRefusal, string> = {
  placement: "keyDialog.typeLocked",
  partials: "keyDialog.partialsLocked",
  specialSize: "keyDialog.specialLocked",
};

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

/**
 * The symbol (and for a line its colour) after the draft's kind changes: a new backstitch takes the next free style
 * and colour (`nextLine`), other kinds the next free character.
 */
export function draftSymbol(ed: Editor, d: KeyDraft, t: EntryKindId, edit?: KeyIndex): Pick<KeyDraft, "sym"> & Partial<Pick<KeyDraft, "ink">> {
  if (isLineStyle(d.sym) === usesLineStyles(t)) return { sym: d.sym };
  return usesLineStyles(t) ? nextLine(ed.doc, edit) : { sym: nextSymbol(ed.doc, ed.state.symbols, edit, t) };
}

export function draftFor(ed: Editor, edit?: KeyIndex): KeyDraft {
  const p = ed.doc, def = defaultMaterials(p);
  const d: KeyDraft = {
    t: "thread", mode: "single", thread: def.thread, slots: [{ id: def.thread || null, n: 1 }, { id: def.second, n: 1 }],
    bead: def.bead, n: p.strands || 2, st: "full", sym: nextSymbol(p, ed.state.symbols, edit), wraps: 2, ink: DEFAULT_LINE_INK, special: specialsOn(p)[0]?.id ?? "",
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
export function draftForDuplicate(ed: Editor, source: KeyIndex): KeyDraft {
  const entry = ed.doc.key[source];
  if (!entry) return draftFor(ed);
  return { ...draftFor(ed, source), sym: nextSymbol(ed.doc, ed.state.symbols, undefined, entry.t, entry.ink) };
}

/** The draft is a blend of 2–3 threads (single-thread kinds only). */
export const usesBlend = (d: KeyDraft) => d.mode === "blend" && entryKind(d.t).fields.includes("blend");

/** Existing blend/combo id for the draft, a placeholder if it would be new, or null when incomplete. */
export function resolveDraftSource(ed: Editor, d: KeyDraft, create: boolean): string | null {
  const p = ed.doc;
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
export function draftColour(ed: Editor, d: KeyDraft): ColorEntry | undefined {
  const src = resolveDraftSource(ed, d, false);
  if (!src) return undefined;
  if (src === "combo:new") return makeComboColor(ed.doc, "combo:preview", { thread: d.thread, bead: d.bead });
  if (src === "blend:new") return makeBlendColor(ed.doc, "blend:preview", { parts: d.slots.map((s) => ({ id: s.id!, n: s.n })) });
  return resolveColor(ed.doc, src);
}

/** Index of an identical existing entry (for the "add anyway" warning), or 0. */
export function duplicateOf(ed: Editor, d: KeyDraft, edit?: KeyIndex): KeyIndex {
  const src = resolveDraftSource(ed, d, false);
  if (!src || src.endsWith(":new")) return 0;
  return findSameKey(ed.doc, draftEntry(d, src), edit);
}

export const usageCount = (ed: Editor, k: KeyIndex) => {
  const u = computeUsage(ed.doc).perEntry.get(k);
  return entryCount(u) + partialCount(u);
};

/** Add or update an entry (SPEC §8 commit rules). Returns the entry index, or null if refused. */
export function commitEntry(ed: Editor, d: KeyDraft, edit?: KeyIndex): KeyIndex | null {
  const p = ed.doc, before = edit ? p.key[edit] : null;
  const used = edit ? usageCount(ed, edit) : 0;
  const preview = resolveDraftSource(ed, d, false);
  if (!preview) return null;
  // on the chart, an entry may become another kind placed the same way (core/pattern/swap, SPEC §15.61)
  const after = cleanEntry(draftEntry(d, before?.src ?? ""), d.sym);
  const refused = before && used && edit ? swapRefusal(p, edit, after) : null;
  if (refused) {
    ed.toast(SWAP_REFUSED[refused]);
    return null;
  }
  // the stitches move layer (cross ↔ bead) or change how they share a cell (floss + bead, a half becoming whole)
  const moves = !!(before && used && swapPlacement(after) === "cell" && (before.t !== after.t || (before.st ?? "full") !== (after.st ?? "full")));
  const retarget = !!(before && used && after.t === "special" && before.special !== after.special);
  return ed.history.transaction("keyEntry", () => {
    const src = resolveDraftSource(ed, d, true)!;
    const entry = draftEntry(d, src);
    // the symbol is taken by another entry: that one gets the edited entry's old symbol, or the next free one
    const mine = { t: entry.t, sym: d.sym, ink: entry.ink };
    const other = p.key.findIndex((e, i) => e && i !== edit && sameSymbol(e, mine));
    const freeFor = (o: KeyIndex) => nextSymbol(p, ed.state.symbols, o, p.key[o]!.t, p.key[o]!.ink);
    if (before && edit) {
      if (other > 0) {
        const o = p.key[other]!, old = { ...o, sym: before.sym };
        const oldFree = isLineStyle(before.sym) === isLineStyle(d.sym) && !p.key.some((e, i) => e && i !== edit && i !== other && sameSymbol(e, old));
        p.key[other] = { ...o, sym: oldFree ? before.sym : freeFor(other) };
      }
      p.key[edit] = keepEntryFields(p.key[edit], cleanEntry(entry, d.sym));
      if (retarget) retargetSpecials(p, edit);
      if (entry.t === "special" && entry.special) turnSpecialOn(p, entry.special);
      const gone = moves ? moveCells(p, edit, edit) : 0;
      ed.changed({ keys: true });
      ed.setActiveEntry(edit);
      if (gone) ed.toast("toasts.swappedCleared", { count: gone });
      else ed.toast("toasts.entryUpdated");
      return edit;
    }
    if (other > 0) p.key[other] = { ...p.key[other]!, sym: nextSymbol(p, ed.state.symbols, undefined, p.key[other]!.t, p.key[other]!.ink) };
    if ((entry.t === "thread" || entry.t === "combo") && entry.n) p.strands = entry.n;
    if (entry.t === "special" && entry.special) turnSpecialOn(p, entry.special);
    const i = addEntry(p, { ...entry, sym: d.sym }, ed.state.symbols);
    ed.changed({ keys: true });
    ed.setActiveEntry(i);
    if (!["pencil", "line", "rect", "filledRect", "fill", "partial"].includes(ed.state.tool)) ed.setTool("pencil");
    ed.toast("toasts.entryAdded");
    return i;
  });
}

/** The key uses special stitch `id`: it's on in the pattern (listed after the others). */
function turnSpecialOn(p: Pattern, id: string) {
  if (!p.specialsOn?.includes(id)) p.specialsOn = [...(p.specialsOn ?? []), id];
}

/** Delete an entry and everything drawn with it. Undoable (unlike the single-file app). */
export function deleteEntry(ed: Editor, i: KeyIndex) {
  const p = ed.doc;
  ed.history.transaction("deleteEntry", () => {
    for (const l of LAYERS) l.remapKeys(l.get(p.layers), (k) => (k === i ? 0 : k));
    p.key[i] = null;
  });
  if (ed.state.activeEntry === i) ed.setActiveEntry(0);
  ed.changed({ keys: true });
  ed.toast("toasts.entryDeleted");
}

export function addCustomColour(ed: Editor, c: Omit<CustomColor, "id">): string {
  const id = shortId("custom");
  ed.doc.customs[id] = { ...c, id };
  void ed.inventory.save(ed.doc.customs[id]);
  if (c.kind === "thread" && ed.doc.brands && !ed.doc.brands.includes(c.brand)) ed.doc.brands = [...ed.doc.brands, c.brand];
  invalidateColors(ed.doc);
  ed.changed({ keys: true });
  return id;
}

/** Change a custom thread or bead (code, name, colour, brand): every entry using it follows. */
export function updateCustomColour(ed: Editor, id: string, c: Partial<Omit<CustomColor, "id" | "kind">>) {
  const old = ed.doc.customs[id];
  if (!old) return;
  ed.doc.customs[id] = { ...old, ...c, id };
  void ed.inventory.save(ed.doc.customs[id]);
  // a thread moved to a brand the pattern doesn't list yet: the brand comes along
  if (old.kind === "thread" && c.brand && ed.doc.brands && !ed.doc.brands.includes(c.brand)) ed.doc.brands = [...ed.doc.brands, c.brand];
  invalidateColors(ed.doc);
  ed.changed({ keys: true });
}
