"use client";

import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import { shopCount, cutsFor } from "@/core/stash/shop";
import { missingOf, type FabricStock, type Stock } from "@/core/stash/views";
import { skeinMetres } from "@/core/calculator/skeins";
import type { Amount, AmountKind } from "@/core/stash/amount";
import { amountKind, amountOf, amountSlide, stepAt, typedSteps, type AmountSlide } from "@/core/stash/amountSteps";
import { amountParts, beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, exactly, FABRIC_CUTS, newPieceId, SCRAP_BEADS, stepsFor, canTake, type BeadStash, type FabricStash, type StashItem, type StashStep, type ThreadStash } from "@/core/stash/stash";
import { WANT_STEP, wantId, wantUnitOf, type Want } from "@/core/stash/wants";
import { takeOut, unwant, wantColour, wantFabric } from "@/editor/orders";
import { snapshot } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { record } from "@/editor/stashSitting";
import type { IconName } from "../kit";
import { useChange } from "../projects/changes";
import { useStashMove, useStashStep } from "./useShopActions";
import { useColourMeter, useFabricMeter } from "./useStockWords";

/* A row of the Stash view: its meter, its amount (the knob's words and moves), its ⋯. Layout: StockRow. */

export interface StepOption {
  id: string;
  label: string;
  title: string;
  disabled: boolean;
  onClick: () => void;
}

export interface RowAction {
  label: string;
  testId?: string;
  icon: IconName;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export interface ColourLine {
  item: ThreadStash | BeadStash;
  /** A Preciosa size, where the colour has more than one; else "". */
  size: string;
  take: StepOption[];
  add: StepOption[];
  /** What the row's amount button shows and does; every change is kept for the sitting's undo (BACKLOG B61). */
  knob: {
    kind: AmountKind;
    amount: Amount;
    pack?: number;
    metres?: number;
    ink: string;
    onSet: (a: Amount) => void;
    /** A skein (a pack, 5 g); `small`: a metre, a bead, 30 beads. */
    onStep: (by: 1 | -1, small: boolean) => void;
    /** The laptop's columns; let go on one of their counts, or typed with a sign: so much more, or less. */
    slide: AmountSlide;
    onSlide: (column: number, at: number, by: 1 | -1) => Promise<unknown>;
    onTyped: (by: 1 | -1, a: Amount) => void;
  };
}

export function useColourStockRow({ entry, kind, items, stock, want }: { entry: ColorEntry; kind: "thread" | "bead"; items: readonly StashItem[]; stock: Stock; want: Want | undefined }) {
  const t = useTranslations("stash");
  const run = useChange();
  const step = useStashStep(), move = useStashMove();
  const meter = useColourMeter();
  const e = libraryColor(entry.id) ?? entry;
  const weighed = kind === "bead" && beadUnit(e) === "weight";
  const own = items.filter((i): i is ThreadStash | BeadStash => i.what === kind);
  const list = own.length ? own : [kind === "thread" ? emptyThread(entry.id) : emptyBead(entry.id, weighed ? DEFAULT_PRECIOSA_SIZE : undefined)];
  const label = `${entry.brand} ${entry.code}`;
  const knobKind = amountKind(kind, e);
  const inWords = (i: ThreadStash | BeadStash) => amountParts(i).map(([k, n]) => t(`amount_${k}`, { n })).join(" · ") || t("none");
  const lines = list.map((item): ColourLine => {
    const stored = items.find((x) => x.id === item.id);
    const option = (k: StashStep, d: 1 | -1): StepOption => {
      const what = t(`step_${k}`, { n: SCRAP_BEADS });
      return { id: k, label: what, title: t(d < 0 ? "takeFrom" : "addTo", { what, code: entry.code }), disabled: d < 0 && !canTake(item, k, entry), onClick: () => void step(entry, kind, item, d, k) };
    };
    const order = stepsFor(item, entry), size = item.what === "bead" && item.size && list.length > 1 ? item.size : "";
    const amount = amountOf(item, knobKind);
    const onSet = (to: Amount) => {
      if (to.whole === amount.whole && to.part === amount.part) return;
      // the wholes first (nothing loose), then what is loose beside them; both at once is one change with one Undo
      const parts: ["whole" | "part", number][] = to.whole === amount.whole ? [["part", to.part]] : !to.part ? [["whole", to.whole]] : [["whole", to.whole], ["part", to.part]];
      let after: ThreadStash | BeadStash = item;
      for (const [part, n] of parts) after = exactly(after, part, n, e).item;
      const what = (size && `${size}: `) + inWords(after);
      record(item.id, stored);
      // that number, slid to or typed, whatever another device did meanwhile, which is then said as a conflict (B2, 4b B7)
      const put = async () => {
        const undo = snapshot({ stash: [item.id] });
        return (await stashStore.put(after)) ? undo : null;
      };
      void run(put, () => t("exactToast", { colour: label, what }));
    };
    const onStep = (by: 1 | -1, small: boolean) => {
      const k: StashStep = knobKind === "thread" ? (small ? "metre" : "skein") : !small ? (weighed ? "grams5" : "pack") : knobKind === "bead" && beadUnit(e) === "piece" ? "piece" : "scrap";
      if (by < 0 && !canTake(item, k, entry)) return;
      record(item.id, stored);
      void step(entry, kind, item, by, k);
    };
    // relative, so two devices that both add keep both
    const slide = amountSlide(item, knobKind, e);
    const onSlide = (column: number, at: number, by: 1 | -1) => {
      const c = slide.columns[column]!;
      record(item.id, stored);
      return move(e, kind, item, [stepAt(c, at, by)], by, t(`amount_${c.unit}`, { n: c.counts[at]! }));
    };
    const onTyped = (by: 1 | -1, typed: Amount) => {
      const { steps, moved } = typedSteps(item, knobKind, by, typed, e);
      if (!steps.length) return;
      const parts = [moved.whole && t(`amount_${knobKind === "thread" ? "skein" : weighed ? "grams" : "pack"}`, { n: moved.whole }), moved.part && t(`amount_${knobKind === "thread" ? "metre" : "bead"}`, { n: moved.part })];
      record(item.id, stored);
      void move(e, kind, item, steps, by, parts.filter(Boolean).join(by > 0 ? " + " : " − "));
    };
    return {
      item, size, take: order.map((k) => option(k, -1)), add: order.map((k) => option(k, 1)),
      knob: { kind: knobKind, amount, ...(e.pack !== undefined ? { pack: e.pack } : {}), ...(kind === "thread" ? { metres: skeinMetres(e) } : {}), ink: e.ink, onSet, onStep, slide, onSlide, onTyped },
    };
  });
  const listed = !!want;
  const unit = wantUnitOf(kind, e);
  const has = own.some((i) => amountParts(i).length > 0);
  const actions: RowAction[] = [
    listed
      ? { label: t("removeFromList"), testId: "stock-unlist", icon: "unlist", onClick: () => void run(() => unwant(wantId(entry.id)), () => t("unlistedToast", { colour: label })) }
      : { label: t("addToList"), testId: "stock-list", icon: "list", onClick: () => void run(() => wantColour(entry.id, kind, unit, shopCount(unit, missingOf(stock), e) || WANT_STEP[unit]), () => t("listedToast", { colour: label })) },
    { label: t("removeAll"), testId: "stock-remove", icon: "trash", danger: true, disabled: !has, onClick: () => void run(() => takeOut(entry.id), () => t("deletedToast", { what: label })) },
  ];
  return { label, lines, meter: meter(kind, stock, e), actions };
}

export function useFabricStockRow({ refId, label, pieces, stock, booked, names, wanted }: {
  refId: string; label: string; pieces: readonly FabricStash[]; stock: FabricStock;
  /** Pieces set aside: piece id → project id; `names`: project id → name. */
  booked: ReadonlyMap<string, string> | undefined; names: ReadonlyMap<string, string>; wanted: readonly string[];
}) {
  const t = useTranslations("stash");
  const run = useChange();
  const meter = useFabricMeter();
  const chips = pieces.map((p) => {
    const project = booked?.get(p.id);
    return { id: p.id, size: t("piece", { w: p.w, h: p.h }), kept: !!project, ...(project ? { title: t("setAsideFor", { name: names.get(project) ?? "" }) } : {}) };
  });
  const add = (w: number, h: number) => {
    const id = newPieceId(refId);
    void run(async () => {
      const undo = snapshot({ stash: [id] });
      return (await stashStore.put({ id, what: "fabric", ref: refId, w, h })) ? undo : null;
    }, () => t("addedToast", { what: t("piece", { w, h }), colour: label }));
  };
  const size = stock.lacking[0] ?? stock.needs[0];
  const [w, h] = (size ? cutsFor(size.w, size.h)[0]! : FABRIC_CUTS[0]!.join("x")).split("x").map(Number) as [number, number];
  const actions: RowAction[] = [
    wanted.length
      ? { label: t("removeFromList"), testId: "stock-unlist", icon: "unlist", onClick: () => void run(() => unwant(wanted), () => t("unlistedToast", { colour: label })) }
      : { label: t("addToList"), testId: "stock-list", icon: "list", onClick: () => void run(() => wantFabric(refId, w, h), () => t("listedToast", { colour: `${label}, ${w} × ${h} ${t("cm")}` })) },
    { label: t("removeAll"), testId: "stock-remove", icon: "trash", danger: true, disabled: !pieces.length, onClick: () => void run(() => takeOut(refId), () => t("deletedToast", { what: label })) },
  ];
  const m = meter(stock);
  // the bar says it when pointed at, with the projects its pieces are set aside for
  const said = [m.line1, m.line2, ...new Set(chips.flatMap((c) => c.title ?? []))].filter(Boolean).join(" · ");
  return {
    pieces: chips, add, actions,
    cuts: FABRIC_CUTS.map(([cw, ch]) => ({ label: t("piece", { w: cw, h: ch }), onClick: () => add(cw, ch) })),
    meter: m.parts ? { label: m.line1, parts: m.parts, hints: { value: said, coming: said, missing: said }, word: m.line2 } : null,
  };
}
