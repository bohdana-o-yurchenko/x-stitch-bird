import { applyMaterials, NEW_MATERIALS, type Materials } from "@/core/pattern/brands";
import { isClear, startClear } from "@/core/pattern/cloth";
import { clampSize, createPattern, DEFAULT_FABRIC } from "@/core/pattern/createPattern";
import { demoPattern } from "@/core/pattern/demo";
import { cleanMeta } from "@/core/pattern/meta";
import { invalidateColors } from "@/core/pattern/resolve";
import type { BaseId, FabricRef, GridNumbering, Pattern, PatternMeta, Point, Size } from "@/core/pattern/types";
import { cleanSetting, SETTING_IDS, type SettingId } from "@/core/calculator/fabric";
import { reframe as reframeCore, resizePattern } from "@/core/transform/wholeChart";
import type { RefWindowData } from "@/persistence/ports";
import type { UnderlayData } from "@/core/underlay/underlay";
import type { Editor } from "../createEditor";
import { PICKING } from "../matching/matching";
import { applySpecials } from "./specials";

/** Make `p` the edited pattern: fresh history, no selection, view fitted, its reference windows restored. */
export function loadPattern(ed: Editor, p: Pattern, refs: RefWindowData[] | null = null, underlay: UnderlayData | null = null) {
  ed.autosave.saveBeforeSwitch();
  invalidateColors(p);
  ed.history.clear();
  ed.tools.cancel();
  const keep = ed.state.activeEntry && p.key[ed.state.activeEntry] ? ed.state.activeEntry : Math.max(0, p.key.findIndex((e, i) => i > 0 && e));
  ed.keep.opening();
  ed.store.setState({ doc: p, arriving: false, selection: null, floating: null, activeEntry: keep, keyForm: null, match: ed.state.tool === "autofill" ? PICKING : null, overlay: { ...ed.state.overlay, chain: null, preview: null } });
  ed.changed({ keys: true, structural: true });
  ed.viewport.fit();
  void ed.references.switchTo(p.id, refs);
  void ed.underlay.switchTo(p.id, underlay);
  // signed in: its own threads join the inventory, its copies catch up
  void ed.inventory.withPattern(p);
  ed.live.opened(p.id);
}

/**
 * The open pattern as changed in another window or device (SPEC §15.34): its content replaced, the view, tool and
 * windows kept; undo starts afresh (its steps were made on the old content). Nothing to save: the account has it.
 */
export function replaceDoc(ed: Editor, p: Pattern) {
  invalidateColors(p);
  ed.history.clear();
  ed.tools.cancel();
  const keep = ed.state.activeEntry && p.key[ed.state.activeEntry] ? ed.state.activeEntry : Math.max(0, p.key.findIndex((e, i) => i > 0 && e));
  ed.store.setState({ doc: p, selection: null, floating: null, activeEntry: keep, keyForm: null });
  ed.changed({ keys: true, structural: true });
  ed.autosave.markSaved();
}

export type NewPatternOptions = {
  name: string;
  w: number;
  h: number;
  count: number;
  /** What it is stitched on (SPEC §15.67); absent: fabric. */
  base?: BaseId;
  /** The fabric's colour; absent: the usual. */
  fabric?: string;
  keepKey: boolean;
  materials?: Materials;
  /** Partial stitches in the toolbar (SPEC §15.63); absent: yes. */
  partials?: boolean;
  /** French knots in the key form (SPEC §15.63); absent: yes. */
  knots?: boolean;
  /** Backstitch in the key form (SPEC §15.63); absent: yes. */
  back?: boolean;
  /** Special stitches turned on, by id; null: none (the key form offers no special stitch). Absent: as the key's. */
  specials?: string[] | null;
};

export function newPattern(ed: Editor, o: NewPatternOptions) {
  const old = ed.doc;
  const p = createPattern(clampSize(o.w), clampSize(o.h), o.name.trim() || "Untitled pattern");
  p.count = o.count;
  p.strands = old.strands;
  if (o.fabric) p.fabric = o.fabric;
  startClear(p);
  if (o.base && o.base !== "fabric") p.base = o.base;

  if (o.keepKey) {
    p.key = old.key.map((e) => (e ? { ...e } : null));
    p.blends = { ...old.blends };
    p.combos = { ...old.combos };
    p.customs = { ...old.customs };
    if (old.specialDefs) p.specialDefs = { ...old.specialDefs };
    if (old.specialsOn) p.specialsOn = [...old.specialsOn];
    // its settings too: the base's thickness, the margins, the calculator's
    for (const f of SETTING_IDS) if (old[f] !== undefined) p[f] = old[f];
  }
  if (o.materials) applyMaterials(p, o.materials);
  // the dialog's choices (from this pattern's, when starting like it)
  if (o.partials === false) p.noPartials = true;
  if (o.knots === false) p.noKnots = true;
  if (o.back === false) p.noBack = true;
  if (o.specials !== undefined) applySpecials(p, o.specials);
  loadPattern(ed, p);
}

/** Size-changing operations: one undo step that also restores the size (SPEC §15 groundwork). */
export function reframe(ed: Editor, label: string, size: Size, offset: Point) {
  ed.history.transaction(label, () => reframeCore(ed.doc, size, offset));
  ed.store.setState({ selection: null });
  ed.changed({ structural: true });
  ed.viewport.fit();
}

export function resize(ed: Editor, w: number, h: number, anchor: "centre" | "topLeft") {
  ed.history.transaction("resize", () => resizePattern(ed.doc, clampSize(w), clampSize(h), anchor));
  ed.store.setState({ selection: null });
  ed.changed({ structural: true });
  ed.viewport.fit();
}

/** The base, its thickness, the margins, the calculator's ease and tails (SPEC §15.67): null puts back the default. */
export type CalcPatch = { base?: BaseId } & { [K in SettingId]?: number | null };

export function setPatternSettings(ed: Editor, s: Partial<Pick<Pattern, "name" | "count" | "fabric" | "brands">> & CalcPatch & { meta?: PatternMeta; grid?: GridNumbering; materials?: Materials; fabricRef?: FabricRef | null; clearCloth?: boolean }) {
  const p = ed.doc;
  // transparent again: back on the cream older apps show; not: the cream is its own
  if (s.clearCloth) s = { ...s, fabric: DEFAULT_FABRIC, fabricRef: null };
  if (s.name !== undefined) p.name = s.name.trim() || "Untitled pattern";
  // the real fabric (SPEC §15.69) comes with its count and colour; changing either by hand, it no longer holds
  const fabricChanged = (s.count !== undefined && s.count !== p.count) || (s.fabric !== undefined && s.fabric.toLowerCase() !== p.fabric.toLowerCase()) || (s.base !== undefined && s.base !== "fabric");
  if (s.fabricRef) p.fabricRef = { ...s.fabricRef };
  else if (s.fabricRef === null || fabricChanged) delete p.fabricRef;
  if (s.count !== undefined) p.count = s.count;
  if (s.fabric !== undefined) p.fabric = s.fabric;
  if (s.clearCloth) p.clearCloth = true;
  else if (s.clearCloth === false || !isClear(p)) delete p.clearCloth;
  applyCalc(p, s);
  if (s.meta) p.meta = cleanMeta(s.meta);
  if (s.grid) p.grid = s.grid;
  if (s.brands) p.brands = [...new Set(s.brands)];
  if (s.materials) applyMaterials(p, s.materials);
  // brands and materials belong with the key (the forms that offer threads follow `keyRevision`)
  ed.changed({ keys: !!(s.brands || s.materials) });
}

/** Sets what's given: a number out of range, or null, puts back the default; fabric is the default base. */
export function applyCalc(p: Pattern, s: CalcPatch) {
  if (s.base !== undefined) {
    if (s.base === "fabric") delete p.base;
    else p.base = s.base;
  }
  for (const f of SETTING_IDS) {
    if (s[f] === undefined) continue;
    const v = cleanSetting(f, s[f]);
    if (v === undefined) delete p[f];
    else p[f] = v;
  }
}

/** Partial stitches in the toolbar or not (SPEC §15.58); they stay while the chart has some. */
export function setPartials(ed: Editor, on: boolean) {
  const p = ed.doc;
  if (on === !p.noPartials) return;
  if (!on && [...p.layers.partials.values()].some((l) => l.length)) return void ed.toast("toasts.partialsUsed");
  if (on) delete p.noPartials;
  else p.noPartials = true;
  ed.changed({ keys: true });
}

/** French knots in the key form or not (SPEC §15.63); they stay while the chart has some. */
export function setKnots(ed: Editor, on: boolean) {
  const p = ed.doc;
  if (on === !p.noKnots) return;
  if (!on && p.layers.knots.some((o) => p.key[o.k]?.t === "knot")) return void ed.toast("toasts.knotsUsed");
  if (on) delete p.noKnots;
  else p.noKnots = true;
  ed.changed({ keys: true });
}

/** Backstitch in the key form or not (SPEC §15.63); it stays while the chart has some. */
export function setBack(ed: Editor, on: boolean) {
  const p = ed.doc;
  if (on === !p.noBack) return;
  if (!on && p.layers.segments.some((l) => p.key[l.k]?.t === "back")) return void ed.toast("toasts.backUsed");
  if (on) delete p.noBack;
  else p.noBack = true;
  ed.changed({ keys: true });
}

/** Nothing in it — no key, no stitches: what's shown while a new pattern is being started (SPEC §15.37). */
export function emptyPattern(): Pattern {
  const p = startClear(createPattern(60, 60, "Untitled pattern"));
  applyMaterials(p, NEW_MATERIALS);
  return p;
}

/** The start design, named in the person's language (SPEC §15.53). */
export const startDesign = (ed: Editor): Pattern => startClear(demoPattern(ed.state.symbols, ed.t("app.startDesign")));
