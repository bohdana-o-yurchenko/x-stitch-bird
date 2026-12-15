"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { Plan, ProjectPlan, ToBuy } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import type { Extra } from "@/core/projects/extras";
import { beadUnit, type StashItem } from "@/core/stash/stash";
import { changeOrder, onItsWay } from "@/editor/orders";
import { useRole } from "../account/useRole";
import { useOrders } from "../stash/useOrders";
import { useWants } from "../stash/useWants";
import { useFlash } from "./changes";
import type { FabricRow, Item, Unit } from "./buyList";
import { fabricById, ownFabrics } from "@/editor/fabrics";

/**
 * What to buy, without its layout (SPEC §15.72–15.73, §15.77): the colours to buy, on their way or just come (shown
 * green until the page is left), the fabric pieces, what is to get besides; what ordering, receiving and cancelling do.
 */
export function useBuyList({ toBuy, plan, project, stash }: {
  toBuy: ToBuy;
  plan: Plan;
  /** The list is this project's: orders are pinned to it, and only its colours show on their way. */
  project?: ProjectPlan;
  stash: ReadonlyMap<string, StashItem> | null;
}) {
  const t = useTranslations("projectsPage");
  const orders = useOrders();
  // without Pro the list is only looked at: nothing is ordered or received
  const canEdit = useRole("stitch") === "use";
  const flash = useFlash();
  // a wished-for project's list is what it would lack: nothing is set aside for it yet
  const wish = project?.project.status === "wish";
  // received here: shown green until the page is left
  const [received, setReceived] = useState<Item[]>([]);
  const [receivedFabric, setReceivedFabric] = useState<ReadonlySet<string>>(new Set());
  /** Things to get (a blank, a checklist item) got here: shown ticked until the page is left. */
  const [gotExtras, setGotExtras] = useState<ReadonlyMap<string, { project: Project; extra: Extra }>>(new Map());
  const keyOf = (q: Project, e: Extra) => `${q.id}|${e.id}`;
  const gotHere = (q: Project, e: Extra) => () => setGotExtras((m) => new Map(m).set(keyOf(q, e), { project: q, extra: { ...e, state: "got" } }));
  /** The piece to order, by project ("35x50"). */
  const [sizes, setSizes] = useState<Record<string, string>>({});
  /** The projects a colour is bought for: those that lack it or wait for it — the same whatever the row's state. */
  const whose = (ref: string) => plan.projects.filter((p) => [...p.threads, ...p.beads].some((l) => (l.sub ?? l.need.ref) === ref && !l.would && (l.short > 0 || l.coming > 0))).map((p) => p.project);
  const lineOf = (ref: string) => (project ? [...project.threads, ...project.beads].find((l) => l.need.ref === ref) : undefined);

  // every colour once, in the order the projects list them (a row keeps its place while its state changes)
  const place = new Map<string, number>();
  for (const pp of project ? [project] : plan.projects) for (const l of [...pp.threads, ...pp.beads]) if (!place.has(l.need.ref)) place.set(l.need.ref, place.size);
  const items = new Map<string, Item>();
  for (const x of toBuy.threads) items.set(x.need.ref, { ref: x.need.ref, kind: "thread", hex: x.need.hex, label: `${x.need.brand} ${x.need.code}`, name: x.need.name, short: x.metres, units: x.skeins, projects: x.projects });
  for (const x of toBuy.beads) items.set(x.need.ref, { ref: x.need.ref, kind: "bead", hex: x.need.hex, label: `${x.need.brand} ${x.need.code}`, name: x.need.name, short: x.beads, units: x.packs ?? 0, projects: x.projects });
  for (const i of onItsWay(stash).filter((i) => !project || place.has(i.ref))) {
    const had = items.get(i.ref);
    if (had) had.coming = i;
    else {
      const e = libraryColor(i.ref), l = [...plan.projects.flatMap((p) => [...p.threads, ...p.beads])].find((x) => x.need.ref === i.ref);
      items.set(i.ref, { ref: i.ref, kind: i.what, hex: e?.hex ?? l?.need.hex ?? "#CCCCCC", label: e ? `${e.brand} ${e.code}` : l ? `${l.need.brand} ${l.need.code}` : i.ref, name: e?.name ?? l?.need.name ?? "", short: 0, units: 0, projects: [], coming: i });
    }
  }
  // what's on the list by hand: on the all-projects list (a project's own list is what it lacks)
  const wants = useWants();
  const listed = project ? [] : [...(wants.items?.values() ?? [])];
  for (const w of listed) {
    if (w.what === "fabric") continue;
    const had = items.get(w.ref);
    if (had) had.want = w;
    else {
      const e = libraryColor(w.ref);
      items.set(w.ref, { ref: w.ref, kind: w.what, hex: e?.hex ?? "#CCCCCC", label: e ? `${e.brand} ${e.code}` : w.ref, name: e?.name ?? "", short: 0, units: w.n, projects: [], want: w });
    }
  }
  for (const r of received) if (!items.has(r.ref)) items.set(r.ref, { ...r, coming: undefined, want: undefined, short: -1 });
  const sorted = [...items.values()].sort((a, b) => (place.get(a.ref) ?? 1e9) - (place.get(b.ref) ?? 1e9) || a.label.localeCompare(b.label));
  const floss = sorted.filter((i) => i.kind === "thread"), beads = sorted.filter((i) => i.kind === "bead");

  const unitOf = (i: Item): Unit => (i.kind === "thread" ? "skeins" : (() => {
    const e = libraryColor(i.ref), u = e ? beadUnit(e) : "pack";
    return u === "weight" ? "grams" : u === "piece" ? "loose" : "packs";
  })());
  const setAmount = (i: Item, u: Unit, n: number) => {
    const l = lineOf(i.ref);
    void changeOrder(i.ref, i.kind, u, n, project && l ? { id: project.project.id, want: l.want } : undefined);
  };
  const cancel = (i: Item) => void orders.cancel(i.coming!.id, () => t("cancelledToast", { colour: i.label }));
  const receive = (list: Item[]) => {
    const ids = list.map((i) => i.coming!.id), refs = new Set(list.map((i) => i.ref));
    // shown at once; not saved — not received
    setReceived((r) => [...r.filter((x) => !refs.has(x.ref)), ...list]);
    void orders.receive(ids, () => (list.length === 1 ? t("receivedToast", { colour: list[0]!.label }) : t("receivedAllToast", { n: list.length }))).then((ok) => {
      if (!ok) setReceived((r) => r.filter((x) => !refs.has(x.ref)));
    });
  };

  // fabric: what's to buy, what's on its way, what just came
  const fabrics: FabricRow[] = [];
  for (const pp of project ? [project] : plan.projects) {
    const f = pp.fabric;
    // a wished-for project's fabric is on its own list only, as its floss is
    if (!f || (f.would && !project)) continue;
    // a blank got for this project alone: its row here, as the fabric is (not under To get)
    const base = pp.extras.find((e) => e.kind === "base");
    if (f.source === "own" && base) {
      const got = gotExtras.get(keyOf(pp.project, base));
      if (f.short || got) fabrics.push({ project: pp, piece: null, blank: got?.extra ?? base });
      continue;
    }
    if (f.short) fabrics.push({ project: pp, piece: null });
    else if (f.piece && (f.piece.ordered || receivedFabric.has(f.piece.id))) fabrics.push({ project: pp, piece: f.piece });
  }
  for (const w of listed) if (w.what === "fabric") fabrics.push({ project: null, want: w, piece: null });
  // pieces ordered by hand (for no project): on their way, or just come
  const forProjects = new Set(fabrics.map((f) => f.piece?.id));
  if (!project)
    for (const i of stash?.values() ?? [])
      if (i.what === "fabric" && !forProjects.has(i.id) && !plan.pieces.has(i.id) && (i.ordered || receivedFabric.has(i.id))) fabrics.push({ project: null, piece: i });
  const receiveFabric = (id: string, label: string) => {
    setReceivedFabric((r) => new Set(r).add(id));
    void orders.receive([id], () => t("receivedToast", { colour: label })).then((ok) => {
      if (!ok) setReceivedFabric((r) => new Set([...r].filter((x) => x !== id)));
    });
  };
  /** Ordered or bought, a piece of fabric for a project (its size as "35x50"); one bought is shown as come. */
  const getFabricFor = (pp: ProjectPlan, ref: string, size: string, how: "order" | "buy", label: string) => {
    const [w, h] = size.split("x").map(Number) as [number, number];
    void orders.getFabric(how, pp.project.id, ref, w, h, () => t(how === "order" ? "orderedToast" : "boughtToast", { what: `${w} × ${h} ${t("cm")}`, colour: label })).then((ok) => {
      if (!ok || how !== "buy") return;
      const p = [...(stash?.values() ?? [])].find((x) => x.what === "fabric" && x.ref === ref && x.w === w && x.h === h && !x.ordered);
      if (p) setReceivedFabric((r) => new Set(r).add(p.id));
    });
  };
  /** Ordered or bought, a piece put on the list by hand. */
  const getHandFabric = (how: "order" | "buy", ref: string, w: number, h: number, label: string, wantId: string) =>
    void orders.getFabric(how, null, ref, w, h, () => t(how === "order" ? "orderedToast" : "boughtToast", { what: `${w} × ${h} ${t("cm")}`, colour: label }), wantId);
  /** A piece ordered by hand came: shown as come (not waiting for the save). */
  const receiveHandPiece = (id: string, label: string) => {
    setReceivedFabric((r) => new Set(r).add(id));
    void orders.receive([id], () => t("receivedToast", { colour: label }));
  };
  const cancelPiece = (id: string, label: string) => void orders.cancel(id, () => t("cancelledToast", { colour: label }));
  const unlist = (id: string, label: string) => void orders.unwant(id, () => t("unlistedToast", { colour: label }));
  /** A colour bought here: shown as in the stash until the page is left. */
  const markReceived = (i: Item) => setReceived((r) => [...r.filter((x) => x.ref !== i.ref), i]);

  const toBuyNow = sorted.filter((i) => (i.short > 0 || i.want) && !i.coming);
  const nothing = !toBuyNow.length && !toBuy.fabrics.length && !toBuy.extras.length && !listed.length;
  const flashed = (ref: string) => [...flash].some((k) => k.endsWith(`|${ref}`));
  // what a project has to get besides: its one-off base and checklist, under the project (ticked from here too)
  // (a blank is a row of Fabric); one got here stays, ticked, until the page is left
  const extraRows = plan.projects.flatMap((pp) => {
    const list = toBuy.extras.filter((x) => x.project === pp.project.id && x.extra.kind === "item").map((x) => x.extra);
    const got = [...gotExtras.values()].filter((g) => g.project.id === pp.project.id && g.extra.kind === "item" && !list.some((e) => e.id === g.extra.id)).map((g) => g.extra);
    return [...list, ...got].map((extra) => ({ pp, extra }));
  });

  /** A fabric of the catalogue or one's own, by its id. */
  const fabricOf = (ref: string) => fabricById(ref, ownFabrics.peek() ?? []);

  return {
    t, canEdit, flash, wish, listed, sorted, floss, beads, fabrics, extraRows, toBuyNow, nothing,
    sizes, setSizes, place, whose, lineOf, unitOf, setAmount, cancel, receive, receiveFabric, getFabricFor, getHandFabric, receiveHandPiece, cancelPiece, unlist, markReceived,
    keyOf, gotHere, flashed, fabricOf,
  };
}
