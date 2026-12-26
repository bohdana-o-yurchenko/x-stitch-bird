"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import { shopCount, cutsFor } from "@/core/stash/shop";
import { missingOf, type FabricStock, type Stock } from "@/core/stash/views";
import { amountParts, beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, exactly, FABRIC_CUTS, newPieceId, SCRAP_BEADS, stepsFor, canTake, type BeadStash, type FabricStash, type StashItem, type StashStep, type ThreadStash } from "@/core/stash/stash";
import { WANT_STEP, wantId, wantUnitOf, type Want } from "@/core/stash/wants";
import { setExactly, takeOut, unwant, wantColour, wantFabric } from "@/editor/orders";
import { snapshot } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import type { IconName } from "../kit";
import { useChange } from "../projects/changes";
import { STEP_WORDS, useStashStep } from "./useShopActions";
import { useColourMeter, useFabricMeter } from "./useStockWords";
import { fits } from "@/core/projects/fabric";

/* A row of the Stash view (tables redesign): its meter, its amount and − / +, its ⋯. Layout: StockRowView. */

export interface StepOption {
  id: string;
  label: string;
  title: string;
  disabled: boolean;
  onClick: () => void;
}

export interface Hero {
  n: string;
  unit: string;
  extra: string;
}

export interface RowAction {
  label: string;
  icon: IconName;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** The big number of a stash entry: whole skeins or packs, what's loose under it. */
function useHero() {
  const t = useTranslations("stash");
  return (item: ThreadStash | BeadStash): Hero => {
    if (item.what === "thread") {
      const m = (n: number) => `${n} ${t("metreMark")}`;
      if (item.skeins) return { n: String(item.skeins), unit: t("unitWord_skein", { n: item.skeins }), extra: item.metres ? m(item.metres) : "" };
      return { n: String(item.metres), unit: item.metres ? t("metreMark") : "", extra: "" };
    }
    const loose = item.loose + item.scraps * SCRAP_BEADS, grams = item.grams ?? 0;
    if (item.grams !== undefined && (grams || !item.packs)) return { n: String(grams), unit: grams ? t("unitWord_gram") : "", extra: loose ? t("amount_bead", { n: loose }) : "" };
    if (item.packs) return { n: String(item.packs), unit: t("unitWord_pack", { n: item.packs }), extra: loose ? t("amount_bead", { n: loose }) : "" };
    return { n: String(loose), unit: loose ? t("unitWord_bead", { n: loose }) : "", extra: "" };
  };
}

export interface ColourLine {
  item: ThreadStash | BeadStash;
  stored: StashItem | undefined;
  /** The amount in words (the typed field's). */
  words: string;
  size: string;
  hero: Hero;
  take: StepOption[];
  add: StepOption[];
  empty: boolean;
  /** Exactly n skeins (packs, grams) and nothing loose, or n metres (beads) beside them; said with Undo. */
  setExactly: (part: "whole" | "part", n: number) => void;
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
  const hero = useHero();
  const { just, say } = useJust();
  const e = libraryColor(entry.id) ?? entry;
  const weighed = kind === "bead" && beadUnit(e) === "weight";
  const own = items.filter((i): i is ThreadStash | BeadStash => i.what === kind);
  const list = own.length ? own : [kind === "thread" ? emptyThread(entry.id) : emptyBead(entry.id, weighed ? DEFAULT_PRECIOSA_SIZE : undefined)];
  const label = `${entry.brand} ${entry.code}`;
  const inWords = (i: ThreadStash | BeadStash) => amountParts(i).map(([k, n]) => t(`amount_${k}`, { n })).join(" · ") || t("none");
  const lines = list.map((item): ColourLine => {
    const option = (k: StashStep, d: 1 | -1): StepOption => {
      const [unit, n] = STEP_WORDS[k], what = t(`step_${k}`, { n: SCRAP_BEADS });
      return {
        id: k, label: what, title: t(d < 0 ? "takeFrom" : "addTo", { what, code: entry.code }), disabled: d < 0 && !canTake(item, k, entry),
        onClick: () => {
          say(item.id, `${d > 0 ? "+" : "−"}${t(`amount_${unit}`, { n })}`);
          void step(entry, kind, item, d, k);
        },
      };
    };
    const order = stepsFor(item, entry), steps = [...order].reverse();
    const size = item.what === "bead" && item.size && list.length > 1 ? `${item.size}: ` : "";
    return {
      item, stored: items.find((x) => x.id === item.id), size,
      words: size + inWords(item),
      setExactly: (part, n) => {
        const to = exactly(item, part, n, e);
        if (!to.steps.length) return;
        const what = size + inWords(to.item);
        say(item.id, what);
        void run(() => setExactly(item, part, n, e), () => t("exactToast", { colour: label, what }));
      },
      hero: hero(item), take: steps.map((k) => option(k, -1)), add: order.map((k) => option(k, 1)), empty: !amountParts(item).length,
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
  return { label, lines, meter: meter(kind, stock, e), actions, just };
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
