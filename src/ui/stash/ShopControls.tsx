"use client";

import type { ReactNode } from "react";
import type { BeadStash, FabricStash, ThreadStash } from "@/core/stash/stash";
import { WANT_STEP, type FabricWant } from "@/core/stash/wants";
import { ColourToOrderView, ComingView, FabricShopRowView, FabricToBuyView, FabricWantedView, GetButtonsView, ShopRowView, StepperView, ToBuyReadOnlyView } from "./ShopControlsView";
import { cutsFor, orderable } from "./shopMath";
import { useComing, useFabricToBuy, useFabricWanted, useShopRow, useToBuy } from "./useShopControls";

/*
 * Buying, the same everywhere (BACKLOG B61): the Shopping view of Floss, Beads and Fabrics, and the Shopping page. The
 * logic is in `useShopControls.ts`, the looks in `ShopControlsView.tsx`; these are the connected parts the pages use.
 */

export { cutChoices, cutsFor, needIn, orderable } from "./shopMath";
export { GetButtonsView as GetButtons } from "./ShopControlsView";
export { ShopLineView as ShopLine } from "./ShopControlsView";

/** The amount to buy of a colour: − [n] + unit (read-only: the amount). Changing it puts it on the shopping list. */
export function ToBuyStepper({ refId, kind, need, canEdit, bare }: { refId: string; kind: "thread" | "bead"; need: number; canEdit: boolean; bare?: boolean }) {
  const b = useToBuy(refId, kind, need);
  if (!canEdit) return <ToBuyReadOnlyView n={b.n} unit={b.unit} />;
  return <StepperView n={b.n} unit={b.unit} step={WANT_STEP[b.unit]} label={b.label} disabled={false} onChange={b.change} bare={bare} />;
}

/**
 * Bought / Ordered for a colour, the amount the stepper shows. `forProject`: from that project's list — what it lacked
 * is pinned to it. `onGot`: told when it's done.
 */
export function ToBuyButtons({ refId, kind, need, forProject, onGot, orderOnly }: { refId: string; kind: "thread" | "bead"; need: number; forProject?: { id: string; short: number }; onGot?: (how: "buy" | "order", ok: boolean) => void; orderOnly?: boolean }) {
  const b = useToBuy(refId, kind, need);
  const get = (how: "buy" | "order") => void b.get(how, forProject).then((ok) => onGot?.(how, ok));
  return <GetButtonsView onBuy={orderOnly ? undefined : () => get("buy")} onOrder={() => get("order")} disabled={b.n <= 0} />;
}

/** A colour to order, in one piece: the amount and Ordered. */
function ColourToOrder({ refId, kind, need, canEdit }: { refId: string; kind: "thread" | "bead"; need: number; canEdit: boolean }) {
  return <ColourToOrderView stepper={<ToBuyStepper refId={refId} kind={kind} need={need} canEdit={canEdit} />} buttons={canEdit && <ToBuyButtons refId={refId} kind={kind} need={need} orderOnly />} />;
}

/** What's on its way of a colour or a piece: 🚚 how much · since when, Received, ⋯ Cancel the order. */
export function Coming({ item, label, canEdit, onReceived }: { item: ThreadStash | BeadStash | FabricStash; label: string; canEdit: boolean; onReceived?: (ok: boolean) => void }) {
  const c = useComing(item, label, onReceived);
  return <ComingView text={c.text} label={label} canEdit={canEdit} onReceive={c.receive} onCancel={c.cancel} />;
}

/**
 * A fabric to order: a size (the cut a project needs, else the usual ones), then Ordered — or on the list.
 * `forProject`: the piece becomes that project's.
 */
export function FabricToBuy({ refId, label, size: first, forProject, canEdit, list = true }: { refId: string; label: string; size?: string; forProject?: string; canEdit: boolean; list?: boolean }) {
  const f = useFabricToBuy(refId, label, first, forProject);
  if (!canEdit) return null;
  return <FabricToBuyView choices={f.choices} size={f.size} onSize={f.setSize} list={list} onList={f.list} onOrder={f.order} />;
}

/** A piece on the list by hand: its size, Ordered, ⋯ off the list. */
function FabricWanted({ want, label, canEdit }: { want: FabricWant; label: string; canEdit: boolean }) {
  const f = useFabricWanted(want, label);
  return <FabricWantedView what={f.what} label={label} canEdit={canEdit} onOrder={f.order} onUnlist={f.unlist} />;
}

/**
 * A colour's row in the Shopping view (BACKLOG B61): what projects lack of it and for whom, or that it's on the list;
 * what's on its way; the amount to order and Ordered.
 */
export function ShopRow({ refId, kind, lacks, need, projects, coming, canEdit }: { refId: string; kind: "thread" | "bead"; lacks: number; need: number; projects: string[]; coming: ThreadStash | BeadStash | undefined; canEdit: boolean }) {
  const r = useShopRow(refId);
  return <ShopRowView kind={kind} lacks={lacks} projects={projects} listed={r.listed}
    coming={coming && <Coming item={coming} label={r.label} canEdit={canEdit} />}
    order={<ColourToOrder refId={refId} kind={kind} need={orderable(kind, refId, need, canEdit)} canEdit={canEdit} />} />;
}

/**
 * A fabric's row in the Shopping view: the projects that lack a piece of it (and how big), pieces on the list, pieces
 * on their way; a size, then Ordered — for the one project that lacks it, else for none.
 */
export function FabricShopRow({ refId, label, lacking, wanted, coming, canEdit }: { refId: string; label: string; lacking: { project: string; name: string; w: number; h: number }[]; wanted: FabricWant[]; coming: FabricStash[]; canEdit: boolean }) {
  const first = lacking[0];
  return <FabricShopRowView lacking={lacking}
    coming={coming.map((p): ReactNode => <Coming key={p.id} item={p} label={label} canEdit={canEdit} />)}
    wanted={wanted.map((w) => <FabricWanted key={w.id} want={w} label={label} canEdit={canEdit} />)}
    order={<FabricToBuy key={first ? `${first.project}:${first.w}x${first.h}` : "any"} refId={refId} label={label} size={first ? cutsFor(first.w, first.h)[0] : undefined} forProject={lacking.length === 1 ? first!.project : undefined} canEdit={canEdit} />} />;
}

