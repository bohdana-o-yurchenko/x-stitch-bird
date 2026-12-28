"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import { shopCount, cutsFor } from "@/core/stash/shop";
import { missingOf, type FabricStock, type Stock } from "@/core/stash/views";
import { skeinMetres } from "@/core/calculator/skeins";
import type { Amount, AmountKind } from "@/core/stash/amount";
import { amountParts, beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, exactly, FABRIC_CUTS, newPieceId, SCRAP_BEADS, stepsFor, canTake, type BeadStash, type FabricStash, type StashItem, type StashStep, type ThreadStash } from "@/core/stash/stash";
import { WANT_STEP, wantId, wantUnitOf, type Want } from "@/core/stash/wants";
import { setExactly, takeOut, unwant, wantColour, wantFabric } from "@/editor/orders";
import { snapshot } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { record } from "@/editor/stashSitting";
import type { IconName } from "../kit";
import { useChange } from "../projects/changes";
import { useStashStep } from "./useShopActions";
import { useColourMeter, useFabricMeter } from "./useStockWords";
import { fits } from "@/core/projects/fabric";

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
    onSet: (a: Amount, typed?: boolean) => void;
    /** A skein (a pack, 5 g); `small`: a metre, a bead, 30 beads. */
    onStep: (by: 1 | -1, small: boolean) => void;
  };
}

/** Whole skeins (packs, grams) and what is loose beside them (leftovers counted among loose beads). */
const amountOf = (item: ThreadStash | BeadStash, kind: AmountKind): Amount =>
  item.what === "thread" ? { whole: item.skeins, part: item.metres } : { whole: kind === "gram" ? (item.grams ?? 0) : item.packs, part: item.loose + item.scraps * SCRAP_BEADS };

/** Skeins (packs, grams) and what is loose beside them set together: one write, one Undo. */
async function setBoth(item: ThreadStash | BeadStash, to: Amount, e: Pick<ColorEntry, "brand" | "pack">) {
  const first = exactly(item, "whole", to.whole, e), steps = [...first.steps, ...exactly(first.item, "part", to.part, e).steps];
  const undo = snapshot({ stash: [item.id] });
  const of = { what: item.what, ref: item.ref, ...(item.what === "bead" && item.size ? { size: item.size } : {}) };
  const look = { brand: e.brand, ...(e.pack !== undefined ? { pack: e.pack } : {}) };
  return (await stashStore.applyMany(steps.map(([k, by]) => ({ id: item.id, change: "stash.step" as const, args: [of, k, by, look] })))) ? undo : null;
}

/** A change just made from the row: the badge that flies to the amount. `n` tells one from the next. */
function useJust() {
  const [just, setJust] = useState<{ n: number; key: string; text: string } | null>(null);
  useEffect(() => {
    if (!just) return;
    const timer = setTimeout(() => setJust(null), 1200);
    return () => clearTimeout(timer);
  }, [just]);
  return { just, say: (key: string, text: string) => setJust((j) => ({ n: (j?.n ?? 0) + 1, key, text })) };
}

export function useColourStockRow({ entry, kind, items, stock, want }: { entry: ColorEntry; kind: "thread" | "bead"; items: readonly StashItem[]; stock: Stock; want: Want | undefined }) {
  const t = useTranslations("stash");
  const run = useChange();
  const step = useStashStep();
  const meter = useColourMeter();
  const e = libraryColor(entry.id) ?? entry;
  const weighed = kind === "bead" && beadUnit(e) === "weight";
  const own = items.filter((i): i is ThreadStash | BeadStash => i.what === kind);
  const list = own.length ? own : [kind === "thread" ? emptyThread(entry.id) : emptyBead(entry.id, weighed ? DEFAULT_PRECIOSA_SIZE : undefined)];
  const label = `${entry.brand} ${entry.code}`;
  const knobKind: AmountKind = kind === "thread" ? "thread" : weighed ? "gram" : "bead";
  const inWords = (i: ThreadStash | BeadStash) => amountParts(i).map(([k, n]) => t(`amount_${k}`, { n })).join(" · ") || t("none");
  const lines = list.map((item): ColourLine => {
    const stored = items.find((x) => x.id === item.id);
    const option = (k: StashStep, d: 1 | -1): StepOption => {
      const what = t(`step_${k}`, { n: SCRAP_BEADS });
      return { id: k, label: what, title: t(d < 0 ? "takeFrom" : "addTo", { what, code: entry.code }), disabled: d < 0 && !canTake(item, k, entry), onClick: () => void step(entry, kind, item, d, k) };
    };
    const order = stepsFor(item, entry), size = item.what === "bead" && item.size && list.length > 1 ? item.size : "";
    const amount = amountOf(item, knobKind);
    const onSet = (to: Amount, typed = false) => {
      if (to.whole === amount.whole && to.part === amount.part) return;
      // the wholes first (nothing loose), then what is loose beside them; both at once is one change with one Undo
      const parts: ["whole" | "part", number][] = to.whole === amount.whole ? [["part", to.part]] : !to.part ? [["whole", to.whole]] : [["whole", to.whole], ["part", to.part]];
      let after: ThreadStash | BeadStash = item;
      for (const [part, n] of parts) after = exactly(after, part, n, e).item;
      const what = (size && `${size}: `) + inWords(after);
      record(item.id, stored);
      // typed: that number whatever another device did meanwhile, which is then said as a conflict (B2); slid: as steps, both count
      const put = async () => {
        const undo = snapshot({ stash: [item.id] });
        return (await stashStore.put(after)) ? undo : null;
      };
      void run(() => (typed ? put() : parts.length === 1 ? setExactly(item, parts[0]![0], parts[0]![1], e) : setBoth(item, to, e)), () => t("exactToast", { colour: label, what }));
    };
    const onStep = (by: 1 | -1, small: boolean) => {
      const k: StashStep = knobKind === "thread" ? (small ? "metre" : "skein") : !small ? (weighed ? "grams5" : "pack") : knobKind === "bead" && beadUnit(e) === "piece" ? "piece" : "scrap";
      if (by < 0 && !canTake(item, k, entry)) return;
      record(item.id, stored);
      void step(entry, kind, item, by, k);
    };
    return {
      item, size, take: [...order].reverse().map((k) => option(k, -1)), add: order.map((k) => option(k, 1)),
      knob: { kind: knobKind, amount, ...(e.pack !== undefined ? { pack: e.pack } : {}), ...(kind === "thread" ? { metres: skeinMetres(e) } : {}), ink: e.ink, onSet, onStep },
    };
  });
  const listed = !!want;
  const unit = wantUnitOf(kind, e);
  const has = own.some((i) => amountParts(i).length > 0);
  const actions: RowAction[] = [
    listed
      ? { label: t("removeFromList"), icon: "unlist", onClick: () => void run(() => unwant(wantId(entry.id)), () => t("unlistedToast", { colour: label })) }
      : { label: t("addToList"), icon: "list", onClick: () => void run(() => wantColour(entry.id, kind, unit, shopCount(unit, missingOf(stock), e) || WANT_STEP[unit]), () => t("listedToast", { colour: label })) },
    { label: t("removeAll"), icon: "trash", danger: true, disabled: !has, onClick: () => void run(() => takeOut(entry.id), () => t("deletedToast", { what: label })) },
  ];
  return { label, lines, meter: meter(kind, stock, e), actions };
}

export interface PieceChip {
  id: string;
  label: string;
  title: string;
  locked: boolean;
  small: boolean;
  fresh: boolean;
  onRemove?: () => void;
}

export function useFabricStockRow({ refId, label, pieces, stock, booked, names, wanted }: {
  refId: string; label: string; pieces: readonly FabricStash[]; stock: FabricStock;
  /** Pieces set aside: piece id → project id; `names`: project id → name. */
  booked: ReadonlyMap<string, string> | undefined; names: ReadonlyMap<string, string>; wanted: readonly string[];
}) {
  const t = useTranslations("stash");
  const run = useChange();
  const meter = useFabricMeter();
  const { just, say } = useJust();
  const enough = (p: FabricStash) => !stock.needs.length || stock.needs.some((n) => fits(n, p));
  const remove = (p: FabricStash) => void run(async () => {
    const undo = snapshot({ stash: [p.id] });
    return (await stashStore.remove(p.id)) ? undo : null;
  }, () => t("deletedToast", { what: `${label} (${t("piece", { w: p.w, h: p.h })})` }));
  const chips = pieces.map((p): PieceChip => {
    const project = booked?.get(p.id), small = !project && !enough(p);
    return {
      id: p.id, label: t("piece", { w: p.w, h: p.h }), locked: !!project, small, fresh: just?.key === p.id,
      title: project ? t("setAsideFor", { name: names.get(project) ?? "" }) : small ? t("tooSmall") : t("freePiece"),
      ...(project ? {} : { onRemove: () => remove(p) }),
    };
  });
  const add = (w: number, h: number) => {
    const id = newPieceId(refId);
    say(id, `+${w} × ${h}`);
    void run(async () => {
      const undo = snapshot({ stash: [id] });
      return (await stashStore.put({ id, what: "fabric", ref: refId, w, h })) ? undo : null;
    }, () => t("addedToast", { what: t("piece", { w, h }), colour: label }));
  };
  const size = stock.lacking[0] ?? stock.needs[0];
  const [w, h] = (size ? cutsFor(size.w, size.h)[0]! : FABRIC_CUTS[0]!.join("x")).split("x").map(Number) as [number, number];
  const actions: RowAction[] = [
    wanted.length
      ? { label: t("removeFromList"), icon: "unlist", onClick: () => void run(() => unwant(wanted), () => t("unlistedToast", { colour: label })) }
      : { label: t("addToList"), icon: "list", onClick: () => void run(() => wantFabric(refId, w, h), () => t("listedToast", { colour: `${label}, ${w} × ${h} ${t("cm")}` })) },
    { label: t("removeAll"), icon: "trash", danger: true, disabled: !pieces.length, onClick: () => void run(() => takeOut(refId), () => t("deletedToast", { what: label })) },
  ];
  return { chips, cuts: FABRIC_CUTS.map(([cw, ch]) => ({ w: cw, h: ch, label: t("piece", { w: cw, h: ch }) })), add, meter: meter(stock), actions, just };
}
