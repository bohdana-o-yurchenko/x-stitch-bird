"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { colourNameIn, fabricTitle, lookHex } from "@/core/fabrics/fabrics";
import { fabricState, hasKit, type MaterialsFilter, type PageMode } from "@/core/projects/materials";
import { bigEnough, type Plan, type ProjectPlan } from "@/core/projects/plan";
import { cutsFor } from "@/core/stash/shop";
import type { FabricStash, StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import type { DotKind, MenuItem, SourceTone } from "../kit";
import { useConfirmFirst, type RowButton } from "../stash/useConfirmFirst";
import { useOrders } from "../stash/useOrders";
import { setSource } from "./projectEdits";
import { projectHref } from "./projectHref";
import { fabricOf, useFabricLine, useFabricTitle } from "./useFabricLine";
import type { Note } from "./useColourTable";

/*
 * The fabric card (tables redesign): the project's fabric, the cut it needs, where it's from and what there is of it.
 * The changes of the fabric itself are useFabricLine's. Layout: FabricCardView.
 */

export interface FabricCardVM {
  hex?: string;
  blank: boolean;
  name: string;
  detail: string;
  hint: string | null;
  menuName: string;
  size: string;
  full: string;
  from: { tone: SourceTone; label: string; items?: MenuItem[] };
  lines: { key: string; dot: DotKind; text: string }[];
  /** Under the lines; `short`: why it's to buy. */
  sub?: { text: string; short?: boolean; own?: boolean };
  note?: Note;
  /** Choose the fabric first: nothing to buy by. */
  unnamed: boolean;
  piece?: { value: string; options: { id: string; label: string }[]; disabled: boolean; onChange: (id: string) => void };
  cut?: { value: string; choices: string[]; onChange: (v: string) => void };
  bought?: RowButton;
  order?: RowButton;
  receive?: RowButton;
  /** A blank of one's own: its thing to get. */
  ownBlank: boolean;
  menu: MenuItem[];
  /** Nothing left to get of it. */
  ready: boolean;
}

export function useFabricCard({ lib, pp, all, stash, canEdit, mode, filter, onNotice, patternCount }: {
  lib: Library; pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean; mode: PageMode; filter: MaterialsFilter; onNotice: (text: string) => void;
  /** The pattern's own count: where the project's differs, its strands are the pattern's (D1). */
  patternCount?: number;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const line = useFabricLine({ lib, pp, all, stash, onNotice });
  const orders = useOrders();
  const button = useConfirmFirst();
  const titleOf = useFabricTitle();
  const [picking, setPicking] = useState(false);
  const [basing, setBasing] = useState(false);
  const [cut, setCut] = useState<string | null>(null);
  const { p, f, n, chosen, choices, busy } = line;

  const pieceLabel = (x: FabricStash) => {
    const fabric = fabricOf(x.ref);
    return `${fabric ? fabricTitle(fabric) : ""} ${x.w} × ${x.h} ${t("cm")}`.trim();
  };
  // only pieces of this fabric (a named one) or of its count (any fabric): the size says it; another fabric, its name too
  const mine = p.fabric.ref ?? n.ref;
  const offered = mine ? choices.same : choices.sameCount;
  const pieces = chosen && !offered.some((x) => x.id === chosen.id) ? [chosen, ...offered] : offered;
  const changed = !!(p.fabric.ref || p.fabric.base || p.fabric.count !== undefined || p.fabric.thickness !== undefined);
  const blank = n.base !== "fabric";
  const known = n.ref && !blank ? fabricOf(n.ref) : undefined;
  const cm = (w: number, h: number) => `${w} × ${h} ${t("cm")}`;
  const size = !n.w ? "—" : blank ? cm(n.w, n.h) : cm(Math.ceil(n.w), Math.ceil(n.h));
  // a blank: its own words (or "Wooden blank, 16 ct"); a real fabric: as in the other tables — article and code, the colour's name beside
  const name = p.fabric.label ?? (known ? fabricTitle(known) : titleOf(n));
  const colour = p.fabric.label ? titleOf(n) : known && known.colourName && known.colourName !== known.code ? colourNameIn(known, locale) : undefined;
  const state = fabricState(all, pp, chosen, !chosen || n.w <= 0 || bigEnough(n, chosen));
  const act = canEdit && mode !== "done";
  const wish = p.status === "wish";

  const lines: FabricCardVM["lines"] = [];
  let sub: FabricCardVM["sub"], note: Note | undefined;
  const toBuy = state.is === "buy" || state.is === "small";
  if (state.is === "own") {
    lines.push({ key: "own", dot: state.state === "got" ? "ok" : state.state === "ordered" ? "way" : "miss", text: t(state.state === "got" ? "checkGot" : state.state === "ordered" ? "checkOrdered" : "toGetTitle") });
    sub = undefined;
  } else if (state.is === "piece" && chosen) {
    lines.push({ key: "ok", dot: "ok", text: t("stateInStash") });
    sub = { text: t("pieceOf", { size: cm(chosen.w, chosen.h) }) };
  } else if (state.is === "coming" && chosen) {
    lines.push({ key: "way", dot: "way", text: t("stateComing", { a: cm(chosen.w, chosen.h) }) });
  } else if (toBuy) {
    lines.push({ key: "short", dot: wish ? "free" : "miss", text: n.w ? t(wish ? "stateWouldLackSize" : "stateShort", { a: size, n: size }) : t("toGetTitle") });
    sub = state.is === "small" && chosen
      ? { text: `${t("pieceOf", { size: cm(chosen.w, chosen.h) })} — ${t("pieceTooSmall")}`, short: true }
      : { text: t(pieces.length ? "pickPiece" : "noFittingPiece"), short: true };
    if (state.is === "buy" && state.taken) {
      const o = state.taken;
      note = { words: t("takenBy"), name: o.project.name, href: projectHref(o.project), place: o.place, more: 0, title: `${t("takenBy")} «${o.project.name}»` };
    }
  }

  const tone: SourceTone = f.source === "stash" ? (chosen ? "stash" : "buy") : "kit";
  const fromItems: MenuItem[] | undefined = !act ? undefined : [
    { label: t("fromKit"), checked: f.source === "kit", disabled: busy || !hasKit(p), onClick: () => void (f.source !== "kit" && setSource(pp, "fabric", "kit")), testId: "from-kit" },
    ...(p.fabric.base ? [{ label: t("fabricFrom_own"), checked: f.source === "own", disabled: busy, onClick: () => void (f.source !== "own" && setSource(pp, "fabric", "own")) }] : [
      { label: t("fromStash"), checked: f.source === "stash" && !!chosen, disabled: busy, onClick: () => void (f.source !== "stash" && setSource(pp, "fabric", "stash")), testId: "from-stash" },
      // to buy: from the stash, on no piece
      { label: t("fromBuy"), checked: f.source === "stash" && !chosen, disabled: busy, onClick: () => void (f.source !== "stash" ? setSource(pp, "fabric", "stash") : chosen && line.pick("")), testId: "from-buy" },
    ]),
    "-",
    { label: t("changeFabricItem"), onClick: () => setPicking(true) },
  ];
  const menu: MenuItem[] = !canEdit || mode === "done" ? [] : ([
    { label: t(n.ref ? "changeFabricItem" : "chooseFabric"), onClick: () => setPicking(true), testId: "project-fabric-pick" },
    { label: t("otherBaseItem"), onClick: () => setBasing(true), testId: "project-base" },
    ...(state.is === "coming" && chosen ? [{ label: t("cancelOrder"), onClick: () => void orders.cancel(chosen.id, () => t("cancelledToast", { colour: name })) }] : []),
    ...(changed ? ["-" as const, { label: t("fabricAsPattern"), onClick: () => void line.reset(), testId: "project-fabric-reset" }] : []),
  ] as MenuItem[]).map((x) => (typeof x === "object" && "onClick" in x ? { ...x, disabled: busy } : x));

  const cuts = toBuy && n.ref && n.w > 0 && !blank ? cutsFor(n.w, n.h) : [];
  const cutSize = cut && cuts.includes(cut) ? cut : cuts[0];
  const get = (how: "buy" | "order") => () => {
    const [w, h] = cutSize!.split("x").map(Number) as [number, number];
    return orders.getFabric(how, p.id, n.ref!, w, h, () => t(how === "order" ? "orderedToast" : "boughtToast", { what: cm(w, h), colour: name }));
  };

  const vm: FabricCardVM = {
    hex: (known && lookHex(known.look)) ?? undefined,
    blank,
    name,
    detail: [colour, blank ? null : t("fabricCount", { count: n.count })].filter(Boolean).join(" · "),
    hint: p.needs?.manual && changed ? t("notRecounted") : p.fabric.count !== undefined && patternCount !== undefined && p.fabric.count !== patternCount ? t("patternStrands") : null,
    menuName: name,
    size: busy ? t("recounting") : size,
    full: blank ? t("blank", { w: n.w, h: n.h }) : n.w ? t("fabricCut", { w: Math.ceil(n.w), h: Math.ceil(n.h), count: n.count }) : t("fabricCount", { count: n.count }),
    from: { tone, label: f.source === "own" ? t("fabricFrom_own") : f.source === "kit" ? t("fromKit") : chosen ? t("fromStash") : t("fromBuy"), items: fromItems },
    lines,
    sub,
    note,
    unnamed: state.is === "unnamed",
    // nothing of its kind in the stash: only that it's to buy
    piece: f.source === "stash" && pieces.length > 0 && state.is !== "coming" ? {
      value: chosen?.id ?? "", disabled: !act || busy, onChange: (id) => void line.pick(id),
      options: pieces.map((x) => ({ id: x.id, label: mine && x.ref === mine ? cm(x.w, x.h) : pieceLabel(x) })),
    } : undefined,
    cut: act && cutSize ? { value: cutSize, choices: cuts, onChange: setCut } : undefined,
    bought: act && cutSize ? button("buy", get("buy"), true) : undefined,
    order: act && cutSize ? button("order", get("order"), true) : undefined,
    receive: act && state.is === "coming" && chosen ? button("receive", () => orders.receive([chosen.id], () => t("receivedToast", { colour: name }))) : undefined,
    ownBlank: state.is === "own",
    menu,
    ready: state.is === "kit" || state.is === "piece" || (state.is === "own" && state.state === "got"),
  };
  return {
    vm, line, picking, basing, pieceLabel,
    closePick: () => setPicking(false),
    closeBase: () => setBasing(false),
    choose: () => setPicking(true),
    /** Shown: always, but while only what's to buy is — then not when nothing of it is. */
    hidden: filter === "buy" && mode !== "done" && vm.ready,
  };
}
