"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatLabel, keyLabelData, labelData, specialLabel } from "@/core/labels/keyLabel";
import { materials } from "@/core/pattern/brands";
import { fullLineStyles, symbolsFor, usedSymbols } from "@/core/pattern/keyEntries";
import {
  addFlossPatch, canAddFloss, canSaveDraft, draftColour, draftEntry, draftFor, draftForDuplicate, draftLines, draftSlot, duplicateOf, inkPatch, kindPatch, kindRefusal,
  lineColourPatch, lineStrandsPatch, modePatch, offeredKinds, resolveDraftSource, symbolPatch, withoutLinePatch, type Edited, type KeyDraft,
} from "@/core/pattern/keyEntryDraft";
import { resolveColor } from "@/core/pattern/resolve";
import type { KeyIndex, StitchTypeId } from "@/core/pattern/types";
import { ENTRY_KINDS, usesLineStyles } from "@/core/entryKinds/registry";
import { hasSpecials, specialDef } from "@/core/specials/specials";
import { STITCH_TYPES } from "@/core/stitches/registry";
import { symbolText } from "@/core/symbols/lineStyles";
import { SWAP_REFUSED, commitEntry, usageCount } from "@/editor/actions/keyEntries";
import { setSpecialOn } from "@/editor/actions/specials";
import { useEditor, useEditorState } from "../../hooks/editor";
import { useTranslate } from "../../i18n/labels";

export interface KeyEntryFormProps {
  edit?: KeyIndex;
  duplicate?: KeyIndex;
}

/** The key form's draft and what each control does to it; the rules are in core/pattern/keyEntryDraft. */
export function useKeyEntryForm({ edit, duplicate }: KeyEntryFormProps) {
  const beadsOn = useEditorState((st) => materials(st.doc).beads.on);
  const knotsOff = useEditorState((st) => !!st.doc.noKnots);
  const backOff = useEditorState((st) => !!st.doc.noBack);
  const tr = useTranslate();
  const ed = useEditor();
  const symbols = useEditorState((st) => st.symbols);
  useEditorState((st) => st.keyRevision);
  const [d, setD] = useState<KeyDraft>(() => duplicate !== undefined ? draftForDuplicate(ed.doc, ed.state.symbols, duplicate) : draftFor(ed.doc, ed.state.symbols, edit));
  const [line, setLine] = useState(0);
  // which special stitch: the picker slid in over the form (SPEC §15.65); "back" — just slid out of it
  const [picking, setPicking] = useState(false);
  const [slid, setSlid] = useState(false);
  // another kind: what it has and the last one hadn't comes from the side the ring went to
  const [way, setWay] = useState<"" | "slideIn" | "slideBack">("");
  const root = useRef<HTMLDivElement>(null);
  const usedOnChart = useMemo(() => (edit ? usageCount(ed, edit) : 0), [ed, edit]);
  const before = edit ? ed.doc.key[edit] : null;
  const edited: Edited = { edit, used: !!usedOnChart };
  const update = (patch: Partial<KeyDraft>) => {
    setD((cur) => ({ ...cur, ...patch }));
  };
  const close = () => ed.closeKeyForm();
  // a new backstitch whose style wasn't picked by hand takes the first style free in its new line colour
  const symPicked = useRef(false);
  const inkPicked = useRef(false);
  const setInk = (ink: string) => {
    inkPicked.current = true;
    update(inkPatch(ed.doc, symbols, ink, !edit && !symPicked.current));
  };
  // a new line whose colour wasn't picked by hand: a chosen style comes in its first free colour
  const pickSymbol = (sym: string) => {
    symPicked.current = true;
    update(symbolPatch(ed.doc, d, sym, !edit && !inkPicked.current));
  };

  const setType = (t2: KeyDraft["t"], patch: Partial<KeyDraft> = {}) => {
    const refused = kindRefusal(ed.doc, d, t2, edited, patch.special);
    if (refused) return ed.toast(SWAP_REFUSED[refused]);
    if (t2 !== d.t) setWay(ENTRY_KINDS.findIndex((k) => k.id === t2) > ENTRY_KINDS.findIndex((k) => k.id === d.t) ? "slideIn" : "slideBack");
    update({ ...kindPatch(ed.doc, symbols, d, t2, edited), ...patch });
    setLine(0);
  };
  /** Why the entry can't become this kind (or this special stitch), in words; null when it can. */
  const whyNot = (t2: KeyDraft["t"], special?: string) => {
    const refused = kindRefusal(ed.doc, d, t2, edited, special);
    return refused ? tr(SWAP_REFUSED[refused]) : null;
  };
  const openPicker = () => {
    setSlid(false);
    setPicking(true);
  };
  const closePicker = () => {
    setPicking(false);
    setSlid(true);
  };
  // a special stitch picked: one from your library comes into the pattern first
  const pickSpecial = (id: string) => {
    if (!specialDef(ed.doc, id)) setSpecialOn(ed, id, true);
    if (d.t === "special") update({ special: id });
    else setType("special", { special: id });
    closePicker();
  };

  const lines = draftLines(d);
  const at = Math.min(line, lines.length - 1);
  const pick = (id: string) => {
    update(lineColourPatch(d, lines[at]!, id));
    // straight on to the next line: a blend's second floss, a combo's bead
    if (at < lines.length - 1) setLine(at + 1);
  };
  /** A change after which the first line is the one filled. */
  const restart = (patch: Partial<KeyDraft>) => {
    update(patch);
    setLine(0);
  };

  const src = resolveDraftSource(ed.doc, d, false);
  const colour = draftColour(ed.doc, d);
  const dup = duplicateOf(ed.doc, d, edit);
  // floss + bead may also be sewn on a grid point, like a French knot
  const stitchChoices: StitchTypeId[] = [...STITCH_TYPES.map((x) => x.id), ...(d.t === "combo" ? ["point" as const] : [])];
  const specialName = d.t === "special" ? specialLabel(ed.doc, d.special || undefined) : undefined;
  const label = colour && src ? formatLabel({ ...labelData({ ...draftEntry(d, src), sym: d.sym }, colour), ...(specialName ? { special: specialName } : {}) }, tr, ", ") : null;
  // a backstitch's symbol is its line style in its line colour: a style is dimmed once every preset colour has it
  const used = new Set(usesLineStyles(d.t) ? fullLineStyles(ed.doc, edit) : usedSymbols(ed.doc, edit));

  const commit = () => {
    if (commitEntry(ed, d, edit) !== null) close();
  };

  useEffect(() => {
    const el = root.current;
    // where the key was pressed, not where the focus is now: Escape that closed a pop-up of the form's stops there
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && el?.contains(e.target as Node) && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return {
    root, d, update, close, commit, canSave: canSaveDraft(ed.doc, d),
    /** An entry of the key is edited, not a new one made. */
    editing: !!before,
    // only the kinds the pattern uses (This pattern uses, SPEC §15.63) — an entry's own kind always; special stitches
    // are the selector's last, an arrow
    kinds: offeredKinds(d.t, { beads: beadsOn, knots: !knotsOff, back: !backOff }),
    setType, whyNot, way,
    specialsHere: hasSpecials(ed.doc),
    /** The special stitch is on the chart: only one of its size can take its place. */
    sizeFixed: usedOnChart && before?.special ? (({ w, h }) => ({ w, h }))(specialDef(ed.doc, before.special) ?? { w: 1, h: 1 }) : null,
    /** The special stitch chosen. */
    special: d.t === "special" ? specialDef(ed.doc, d.special) : undefined,
    picking, slid, openPicker, closePicker, pickSpecial,
    lines: lines.map((l) => ({ ...l, entry: l.id ? resolveColor(ed.doc, l.id) : undefined })),
    at, setLine, pick,
    setStrands: (i: number, n: number) => update(lineStrandsPatch(d, lines[i]!, n)),
    removeLine: (i: number) => restart(withoutLinePatch(d, lines[i]!)),
    setMode: (mode: KeyDraft["mode"]) => restart(modePatch(d, mode)),
    canAddFloss: canAddFloss(d),
    addFloss: () => {
      update(addFlossPatch(d));
      setLine(d.slots.length);
    },
    stitchChoices, symbols: symbolsFor(d.t, symbols), used, pickSymbol, setInk,
    colour, slot: colour && draftSlot(ed.doc, d, colour), label,
    /** The entry already in the key that this one repeats: its symbol and name; none — null. */
    repeats: dup ? `${symbolText(ed.doc.key[dup]!.sym)} ${formatLabel(keyLabelData(ed.doc, ed.doc.key[dup]!), tr).title}` : null,
  };
}

export type KeyEntryFormVM = ReturnType<typeof useKeyEntryForm>;
