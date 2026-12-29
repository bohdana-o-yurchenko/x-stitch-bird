import { computeUsage, entryCount, partialCount } from "@/core/calculator/usage";
import { LAYERS } from "@/core/layers/registry";
import { addEntry, cleanEntry, keepEntryFields, nextSymbol, sameSymbol } from "@/core/pattern/keyEntries";
import * as draft from "@/core/pattern/keyEntryDraft";
import { draftEntry, type KeyDraft } from "@/core/pattern/keyEntryDraft";
import { invalidateColors } from "@/core/pattern/resolve";
import { shortId } from "@/core/pattern/createPattern";
import { isLineStyle } from "@/core/symbols/lineStyles";
import type { CustomColor, EntryKindId, KeyEntry, KeyIndex } from "@/core/pattern/types";
import type { Editor } from "../createEditor";
import type { Pattern } from "@/core/pattern/types";
import { moveCells, retargetSpecials, swapPlacement, swapRefusal, type SwapRefusal } from "@/core/pattern/swap";

export type { KeyDraft };

/** What the key form says when an entry on the chart can't become what was asked. */
export const SWAP_REFUSED: Record<SwapRefusal, string> = {
  placement: "keyDialog.typeLocked",
  partials: "keyDialog.partialsLocked",
  specialSize: "keyDialog.specialLocked",
};

/* The draft and its rules are in core/pattern/keyEntryDraft; here they are asked of the open pattern. */
export const draftSymbol = (ed: Editor, d: KeyDraft, t: EntryKindId, edit?: KeyIndex) => draft.draftSymbol(ed.doc, ed.state.symbols, d, t, edit);
export const draftFor = (ed: Editor, edit?: KeyIndex): KeyDraft => draft.draftFor(ed.doc, ed.state.symbols, edit);
export const draftForDuplicate = (ed: Editor, source: KeyIndex): KeyDraft => draft.draftForDuplicate(ed.doc, ed.state.symbols, source);
export const resolveDraftSource = (ed: Editor, d: KeyDraft, create: boolean) => draft.resolveDraftSource(ed.doc, d, create);
export const draftColour = (ed: Editor, d: KeyDraft) => draft.draftColour(ed.doc, d);
export const duplicateOf = (ed: Editor, d: KeyDraft, edit?: KeyIndex): KeyIndex => draft.duplicateOf(ed.doc, d, edit);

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

/**
 * Delete an entry and everything drawn with it. Undoable (unlike the single-file app). Said here for one that was on the
 * chart; one that wasn't is said by whoever removed it, with Undo (`restoreEntry`).
 */
export function deleteEntry(ed: Editor, i: KeyIndex) {
  const p = ed.doc, used = usageCount(ed, i);
  ed.history.transaction("deleteEntry", () => {
    for (const l of LAYERS) l.remapKeys(l.get(p.layers), (k) => (k === i ? 0 : k));
    p.key[i] = null;
  });
  if (ed.state.activeEntry === i) ed.setActiveEntry(0);
  ed.changed({ keys: true });
  if (used) ed.toast("toasts.entryDeleted");
}

/** Puts back an entry deleted while it wasn't on the chart; with another symbol if a new entry has taken its own. */
export function restoreEntry(ed: Editor, i: KeyIndex, entry: KeyEntry) {
  const p = ed.doc;
  if (p.key[i] !== null) return;
  ed.history.transaction("restoreEntry", () => {
    const taken = p.key.some((e) => e && sameSymbol(e, entry));
    p.key[i] = taken ? { ...entry, sym: nextSymbol(p, ed.state.symbols, undefined, entry.t, entry.ink) } : entry;
  });
  ed.changed({ keys: true });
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
