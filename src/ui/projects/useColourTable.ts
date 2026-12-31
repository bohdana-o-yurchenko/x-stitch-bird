"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import { makeColor, type ColorEntry } from "@/core/color/colorEntry";
import type { CustomColor } from "@/core/pattern/types";
import { freeFor, hasKit, missingOf, pageMode, reservation, rowParts, shopAmount, splitRows, together, type MaterialsFilter, type RowPart } from "@/core/projects/materials";
import type { Line, Plan, ProjectPlan } from "@/core/projects/plan";
import type { BeadNeed, Source, ThreadNeed } from "@/core/projects/projects";
import type { DotKind } from "@/core/stash/coverage";
import { shopCount } from "@/core/stash/shop";
import type { StashItem } from "@/core/stash/stash";
import { colourStocks } from "@/core/stash/views";
import { WANT_STEP, wantId, wantUnitOf, type WantUnit } from "@/core/stash/wants";
import { unpin } from "@/editor/orders";
import type { Library } from "@/editor/library";
import { useBuyStepper, type BuyStepper } from "../common/useBuyStepper";
import type { MenuItem } from "../kit";
import { useConfirmFirst, type RowButton } from "../stash/useConfirmFirst";
import { useOrders } from "../stash/useOrders";
import { useWants } from "../stash/useWants";
import { useChange, useFlash } from "./changes";
import { chooseSource, removeColour, setSub } from "@/editor/projectEdits";
import { projectHref } from "./projectHref";
import { useOwnColours } from "./useOwnColours";
import { colourLabel } from "@/core/labels/colourLabel";

/*
 * A project's floss or beads table as ready rows (tables redesign): what each colour needs, where from, its state and
 * what can be done. Layout: ColourTableView.
 */

type Need = ThreadNeed | BeadNeed;

/** A colour of the catalogue or one's own, by its id. */
const colourOf = (ref: string, own: readonly CustomColor[]): ColorEntry | undefined => {
  const e = libraryColor(ref);
  if (e) return e;
  const c = own.find((x) => x.id === ref);
  return c ? makeColor({ id: c.id, kind: c.kind, brand: c.brand, code: c.code, name: c.name, hex: c.hex, order: 0 }) : undefined;
};

/** A grey line about another project: who has the colour, or who else needs it. */
export interface Note {
  words: string;
  name: string;
  href: string;
  place: number | null;
  more: number;
  title: string;
}

export interface MaterialRow {
  key: string;
  flash: boolean;
  hex: string;
  round: boolean;
  label: string;
  name?: string;
  /** Stitched with another colour: the one it stands in for. */
  insteadOf?: { code: string; undo?: () => void };
  needs: { main: string; sub?: string };
  from: { label: string; items?: MenuItem[]; sub?: string };
  lines: { key: string; dot: DotKind; text: string; title?: string }[];
  note?: Note;
  orders?: string;
  /** How much is on its way, or how much to get. */
  stepper?: BuyStepper;
  bought?: RowButton;
  order?: RowButton;
  receive?: RowButton;
  menu: MenuItem[];
}

export interface ColourTableVM {
  rows: MaterialRow[];
  folded: MaterialRow[];
  open: boolean;
  toggle: () => void;
  /** "≈ 31 skeins", when only what's to buy is shown. */
  total: string | null;
}

export function useColourTable({ lib, kind, pp, all, stash, canEdit, filter, onExtra }: {
  lib: Library;
  kind: "floss" | "beads";
  pp: ProjectPlan;
  all: Plan;
  stash: readonly StashItem[];
  canEdit: boolean;
  filter: MaterialsFilter;
  onExtra: (ref: string, now: number) => void;
}) {
  const t = useTranslations("projectsPage");
  const buying = useBuyStepper();
  const run = useChange();
  const orders = useOrders();
  const wants = useWants();
  const button = useConfirmFirst();
  const flash = useFlash();
  const own = useOwnColours(lib);
  const [subFor, setSubFor] = useState<Need | null>(null);
  const [open, setOpen] = useState(false);
  /** How much to get of a colour, where it isn't what is lacking: for the next Ordered or Bought, not saved. */
  const [typed, setTyped] = useState<Record<string, number | undefined>>({});
  const project = pp.project, mode = pageMode(project.status);
  const thread = kind === "floss" ? "thread" : "bead";
  const lines: Line<Need>[] = kind === "floss" ? pp.threads : pp.beads;
  const stocks = colourStocks(thread, all, stash, (ref) => libraryColor(ref) ?? undefined);
  const labelOf = (ref: string) => {
    const e = colourOf(ref, own);
    return e ? `${e.brand} ${e.code}` : ref;
  };
  const q = (n: number) => (kind === "floss" ? t("metresOnly", { n: Math.round(n * 10) / 10 }) : t("beadsN", { n: Math.ceil(n) }));
  const shop = (unit: WantUnit, n: number) => t(`unit_${unit}`, { n });
  const unitFor = (l: Line<Need>) => {
    const ref = l.sub ?? l.need.ref, e = colourOf(ref, own) ?? { brand: l.need.brand, pack: "pack" in l.need ? l.need.pack : undefined };
    return { ref, unit: wantUnitOf(thread, libraryColor(ref) ?? undefined), e };
  };

  const word = (p: RowPart) =>
    p.is === "stash" ? t("stateInStash") : p.is === "coming" ? t("stateComing", { a: q(p.n) }) : p.is === "setAside" ? t("stateSetAside")
      : p.is === "short" ? t("stateShort", { a: q(p.n) }) : p.is === "wouldLack" ? t("wouldLack", { n: q(p.n) }) : t("wouldHaveIt");

  const noteOf = (l: Line<Need>): Note | undefined => {
    const r = reservation(all, pp, l);
    const first = r?.projects[0];
    if (!r || !first) return undefined;
    return {
      words: t(r.kind === "taken" ? "takenBy" : "alsoNeeded"), name: first.project.name, href: projectHref(first.project), place: first.place, more: r.projects.length - 1,
      title: `${t(r.kind === "taken" ? "takenBy" : "alsoNeeded")} ${r.projects.map((o) => `«${o.project.name}»${o.place ? ` (№${o.place})` : ""}`).join(", ")}`,
    };
  };

  const row = (l: Line<Need>): MaterialRow => {
    const n = l.need, { ref, unit, e } = unitFor(l), need = "metres" in n ? n.metres : n.beads;
    const stand = l.sub ? colourOf(l.sub, own) : undefined;
    const named = colourLabel(n), label = l.sub ? labelOf(l.sub) : named.label, original = named.label;
    const stock = stocks.get(ref);
    // a wished-for project takes nothing: what's ordered of the colour is still to receive here
    const coming = l.coming > 0 || (l.would && !!stock?.orderIds.length);
    const acts = canEdit && mode !== "done" && l.want > 0;
    const amount = filter === "buy" && mode !== "done" ? missingOf(l) : need;
    const inShop = shopAmount(unit, amount, e);
    const listed = wants.items?.get(wantId(ref));
    const count = typed[ref] ?? (listed && listed.what !== "fabric" ? listed.n : shopCount(unit, l.short, e));
    const get = (how: "buy" | "order") => async () => {
      const saved = await orders.getColour(how, ref, thread, { [unit]: count }, () => t(how === "order" ? "orderedToast" : "boughtToast", { what: shop(unit, count), colour: label }), { id: project.id, short: l.short });
      if (saved) setTyped((all) => ({ ...all, [ref]: undefined }));
    };
    const [orderedUnit, orderedN] = (Object.entries(stock?.ordered ?? {})[0] ?? []) as [WantUnit?, number?];

    const pickSource = (source: Source) => () => {
      if (source === l.source) return;
      void run(() => chooseSource(project.id, kind, n.ref, source), () => t(source === "kit" ? "sourceKitToast" : "sourceStashToast", { colour: original }));
    };
    const back = () => void run(() => setSub(project.id, n.ref, null), () => t("swapToast", { from: label, to: original }));
    const replace: MenuItem = { label: t("replaceColour"), icon: "replace", onClick: () => setSubFor(n), testId: "row-replace" };
    const extra = l.source === "kit" && l.want > 0;
    const items: MenuItem[] | undefined = !canEdit || mode === "done" ? undefined
      : l.sub ? [{ label: t("subBack", { colour: original }), testId: "colour-sub-back", icon: "undo" as const, onClick: back }, replace]
      : [
          { label: t("fromKit"), icon: "box", checked: l.source === "kit", disabled: !hasKit(project), aside: q(need), onClick: pickSource("kit"), testId: "from-kit" },
          { label: t("fromStash"), icon: "spool", checked: l.source === "stash", aside: t("freeAside", { a: q(freeFor(all, l)) }), onClick: pickSource("stash"), testId: "from-stash" },
          "-",
          replace,
        ];
    const menu: MenuItem[] = !canEdit || mode === "done" ? [] : [
      replace,
      ...(l.source === "kit" && !l.sub ? [{ label: l.want ? t("changeExtra") : t("addExtra"), testId: "colour-extra", icon: "spool" as const, onClick: () => onExtra(n.ref, l.want) }] : []),
      ...(l.sub ? [{ label: t("subBack", { colour: original }), testId: "colour-sub-back", icon: "undo" as const, onClick: back }] : []),
      ...(coming && stock?.orderIds.length ? [{ label: t("cancelOrder"), testId: "colour-cancel-order", icon: "x" as const, onClick: () => void orders.cancelAll(stock.orderIds, () => t("cancelledToast", { colour: label })) }] : []),
      ...(l.pinned > 0 ? [{ label: t("unpin"), testId: "colour-unpin", icon: "unpin" as const, onClick: () => void run(() => unpin(project.id, n.ref)) }] : []),
      ...(project.needs?.manual ? ["-" as const, { label: t("removeFromProject"), testId: "colour-remove", icon: "trash" as const, danger: true, onClick: () => void run(() => removeColour(project.id, kind, n.ref), () => t("removedColour", { colour: original })) }] : []),
    ];

    const parts = rowParts(l);
    if (l.would && coming && stock) parts.push({ dot: "way", is: "coming", n: stock.coming });
    return {
      key: n.ref,
      flash: flash.has(`${project.id}|${n.ref}`),
      hex: stand?.hex ?? n.hex,
      round: kind === "beads",
      label,
      name: l.sub ? undefined : named.name,
      insteadOf: l.sub ? { code: n.code, undo: canEdit && mode !== "done" ? back : undefined } : undefined,
      needs: { main: amount ? q(amount) : "—", sub: inShop ? shop(inShop.unit, inShop.n) : undefined },
      from: {
        label: l.source === "stash" ? t("fromStash") : extra ? t("fromKitMore") : t("fromKit"),
        sub: extra ? t("moreWanted", { a: q(l.want) }) : undefined,
        items,
      },
      lines: parts.map((p) => ({ key: p.is, dot: p.dot, text: word(p), title: p.is === "setAside" ? t("pinnedTitle") : undefined })),
      note: noteOf(l),
      orders: coming && (stock?.orderIds.length ?? 0) > 1 ? t("ordersN", { n: stock!.orderIds.length }) : undefined,
      stepper: acts && coming && orderedUnit && orderedN ? buying({
        n: orderedN, unit: orderedUnit, step: WANT_STEP[orderedUnit], label,
        onChange: (v) => void orders.change(ref, thread, orderedUnit, v, () => (v ? t("orderedToast", { what: shop(orderedUnit, v), colour: label }) : t("cancelledToast", { colour: label })), { id: project.id, want: l.want }),
      }) : acts && !coming && l.short > 0 ? buying({
        n: count, unit, step: WANT_STEP[unit], min: 1, label, onChange: (v) => setTyped((all) => ({ ...all, [ref]: v })),
      }) : undefined,
      receive: acts && coming && stock?.orderIds.length ? button(`receive:${n.ref}`, () => orders.receive(stock.orderIds, () => t("receivedToast", { colour: label }))) : undefined,
      bought: acts && !coming && l.short > 0 ? button(`buy:${n.ref}`, get("buy")) : undefined,
      order: acts && !coming && l.short > 0 ? button(`order:${n.ref}`, get("order")) : undefined,
      menu,
    };
  };

  const { shown, folded } = splitRows(lines, mode, filter);
  const sums = filter === "buy" && mode !== "done" ? together(shown.map((l) => {
    const { unit, e } = unitFor(l);
    return shopAmount(unit, missingOf(l), e);
  })) : [];
  const vm: ColourTableVM = {
    rows: shown.map(row),
    folded: folded.map(row),
    open,
    toggle: () => setOpen((v) => !v),
    total: sums.length ? `≈ ${sums.map((x) => shop(x.unit, x.n)).join(" · ")}` : null,
  };
  return {
    vm, own, subFor,
    closeSub: () => setSubFor(null),
    /** Another colour of the stash stands in, or none (back to the pattern's). */
    pickSub: (to: string | null) => {
      if (!subFor) return;
      const original = `${subFor.brand} ${subFor.code}`;
      void run(() => setSub(project.id, subFor.ref, to), () => t("swapToast", { from: original, to: to ? labelOf(to) : original }));
    },
  };
}
