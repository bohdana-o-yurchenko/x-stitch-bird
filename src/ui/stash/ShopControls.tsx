"use client";

import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import { DEFAULT_PRECIOSA_SIZE, FABRIC_CUTS, PRECIOSA_SIZES, type BeadStash, type FabricStash, type ThreadStash } from "@/core/stash/stash";
import { WANT_STEP, wantId, wantUnitOf, type FabricWant, type WantUnit } from "@/core/stash/wants";
import { cancelOrderOf, getColour, getFabric, receiveOrders, unwant, wantColour, wantFabric } from "@/editor/orders";
import { useChange } from "../projects/changes";
import { Dropdown, cx, ui } from "../common/widgets";
import { Icon } from "../common/Icon";
import home from "../home/home.module.css";
import { useWants } from "./useWants";
import s from "./shopControls.module.css";

/*
 * Buying, the same everywhere (BACKLOG B61): the Shopping view of Floss, Beads and Fabrics, and the Shopping page. A
 * colour to buy: *to buy − [2] + skeins*, then **Bought** (into the stash) or **Ordered** (on its way). Changing the
 * amount puts it on the shopping list (0 takes it off). What's on its way: 🚚, then **Received**, ⋯ Cancel.
 */

/** "since 3 Dec" for an order with a date. */
function useSince() {
  const t = useTranslations("stash");
  const locale = useLocale();
  return (at: number | undefined) => (at ? t("since", { date: new Date(at).toLocaleDateString(locale, { day: "numeric", month: "short" }) }) : null);
}

/** The number to buy: − [n] + and the unit; typed into, Enter or leaving it saves. */
function Stepper({ n, unit, step, label, disabled, onChange, bare }: { n: number; unit: WantUnit; step: number; label: string; disabled: boolean; onChange: (n: number) => void; bare?: boolean }) {
  const t = useTranslations("stash");
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const v = Number(draft.replace(",", ".").trim() || 0);
    setDraft(null);
    if (Number.isFinite(v) && v >= 0 && v <= 9999) onChange(unit === "grams" ? Math.round(v * 100) / 100 : Math.round(v));
  };
  return (
    <span className={s.stepper} data-testid="to-buy">
      {!bare && <span className={s.toBuy}>{t("toBuy")}</span>}
      <button type="button" className={s.step} disabled={disabled || n <= 0} onClick={() => onChange(Math.max(0, n - step))} aria-label={t("buyLess", { code: label })}>−</button>
      <input className={s.n} value={draft ?? (n ? String(n) : "")} placeholder="0" inputMode="decimal" disabled={disabled} aria-label={t("toBuyOf", { code: label })}
        onFocus={(e) => {
          setDraft(n ? String(n) : "");
          const el = e.currentTarget;
          requestAnimationFrame(() => el.select());
        }}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === "Escape") setDraft(null);
        }} data-testid="to-buy-n" />
      <button type="button" className={s.step} disabled={disabled} onClick={() => onChange(n + step)} aria-label={t("buyMore", { code: label })}>+</button>
      <span className={s.unit}>{t(`unit_${unit}`)}</span>
    </span>
  );
}

/** Bought · Ordered: the two ways a row is bought. */
export function GetButtons({ onBuy, onOrder, disabled }: { onBuy: () => void; onOrder: () => void; disabled?: boolean }) {
  const t = useTranslations("projectsPage");
  return (
    <span className={s.get}>
      <button type="button" className={cx(ui.btn, ui.sm, s.bought)} disabled={disabled} onClick={onBuy} title={t("boughtTitle")} data-testid="bought">{t("bought")}</button>
      <button type="button" className={cx(ui.btn, ui.sm)} disabled={disabled} onClick={onOrder} title={t("orderedTitle")} data-testid="order">{t("orderIt")}</button>
    </span>
  );
}

/** A colour to buy, read from the shopping list: its unit, the amount (the list's, else `need`), and what changes it. */
function useToBuy(refId: string, kind: "thread" | "bead", need: number) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const run = useChange();
  const wants = useWants();
  const e = libraryColor(refId);
  const label = e ? `${e.brand} ${e.code}` : refId;
  const unit = wantUnitOf(kind, e), listed = wants.items?.get(wantId(refId));
  const n = listed && listed.what !== "fabric" ? listed.n : need;
  // the amount changed: on the list with it (quietly — the row shows it); none: off the list
  const change = (next: number) => {
    if (next > 0) void wantColour(refId, kind, unit, next);
    else if (listed) void run(() => unwant(listed.id), () => t("unlistedToast", { colour: label }));
  };
  const get = (how: "buy" | "order", forProject?: { id: string; short: number }) =>
    run(() => getColour(how, refId, kind, { [unit]: n }, forProject), () => tp(how === "order" ? "orderedToast" : "boughtToast", { what: tp(`unit_${unit}`, { n }), colour: label }));
  return { label, unit, n, change, get };
}

/** The amount to buy of a colour: − [n] + unit (read-only: the amount). Changing it puts it on the shopping list. */
export function ToBuyStepper({ refId, kind, need, canEdit, bare }: { refId: string; kind: "thread" | "bead"; need: number; canEdit: boolean; bare?: boolean }) {
  const tp = useTranslations("projectsPage");
  const b = useToBuy(refId, kind, need);
  if (!canEdit) return b.n ? <b className={s.readOnly}>{tp(`unit_${b.unit}`, { n: b.n })}</b> : null;
  return <Stepper n={b.n} unit={b.unit} step={WANT_STEP[b.unit]} label={b.label} disabled={false} onChange={b.change} bare={bare} />;
}

/**
 * Bought / Ordered for a colour, the amount the stepper shows. `forProject`: from that project's list — what it lacked
 * is pinned to it. `onGot`: told when it's done.
 */
export function ToBuyButtons({ refId, kind, need, forProject, onGot }: { refId: string; kind: "thread" | "bead"; need: number; forProject?: { id: string; short: number }; onGot?: (how: "buy" | "order", ok: boolean) => void }) {
  const b = useToBuy(refId, kind, need);
  const get = (how: "buy" | "order") => void b.get(how, forProject).then((ok) => onGot?.(how, ok));
  return <GetButtons onBuy={() => get("buy")} onOrder={() => get("order")} disabled={b.n <= 0} />;
}

/** A colour to buy, in one piece: the amount and Bought / Ordered. */
export function ColourToBuy({ refId, kind, need, canEdit }: { refId: string; kind: "thread" | "bead"; need: number; canEdit: boolean }) {
  return (
    <span className={s.buy}>
      <ToBuyStepper refId={refId} kind={kind} need={need} canEdit={canEdit} />
      {canEdit && <ToBuyButtons refId={refId} kind={kind} need={need} />}
    </span>
  );
}

/** What's on its way of a colour or a piece: 🚚 how much · since when, Received, ⋯ Cancel the order. */
export function Coming({ item, label, canEdit, onReceived }: { item: ThreadStash | BeadStash | FabricStash; label: string; canEdit: boolean; onReceived?: (ok: boolean) => void }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const run = useChange();
  const since = useSince();
  const what = item.what === "fabric" ? `${item.w} × ${item.h} ${t("cm")}` : Object.entries(item.ordered ?? {}).map(([k, v]) => tp(`unit_${k}`, { n: v })).join(" + ");
  return (
    <span className={s.coming} data-testid="coming">
      <span className={s.comingText}><Icon name="truck" size={13} />{[what, since(item.orderedAt)].filter(Boolean).join(" · ")}</span>
      {canEdit && (
        <>
          <button type="button" className={cx(ui.btn, ui.sm, s.bought)} onClick={() => void run(() => receiveOrders([item.id]), () => tp("receivedToast", { colour: label })).then((ok) => onReceived?.(ok))} data-testid="received">{tp("received")}</button>
          <Dropdown className={home.more} title={tp("moreFor", { name: label })} label="⋯" items={[{ label: tp("cancelOrder"), onClick: () => void run(() => cancelOrderOf(item.id), () => tp("cancelledToast", { colour: label })) }]} />
        </>
      )}
    </span>
  );
}

/** The usual cuts and, when given, one's own size first ("35x50"). */
export const cutChoices = (own?: string) => [...new Set([...(own ? [own] : []), ...FABRIC_CUTS.map(([w, h]) => `${w}x${h}`)])];

/** The pieces to order for a need, the smallest first: the usual cuts it fits on (either way round), and its very size. */
export function cutsFor(w: number, h: number): string[] {
  const a = Math.ceil(w), b = Math.ceil(h);
  const cuts = FABRIC_CUTS.filter(([x, y]) => (x >= a && y >= b) || (x >= b && y >= a)).map(([x, y]) => `${x}x${y}`);
  return [...new Set([...cuts, `${Math.max(1, a)}x${Math.max(1, b)}`])];
}

/**
 * A fabric to buy: a size (the cut a project needs, else the usual ones), then Bought / Ordered — or on the list.
 * `forProject`: the piece becomes that project's.
 */
export function FabricToBuy({ refId, label, size: first, forProject, canEdit, list = true }: { refId: string; label: string; size?: string; forProject?: string; canEdit: boolean; list?: boolean }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const run = useChange();
  const choices = cutChoices(first);
  const [size, setSize] = useState(choices[0]!);
  if (!canEdit) return null;
  const [w, h] = size.split("x").map(Number) as [number, number];
  const what = `${w} × ${h} ${t("cm")}`;
  const get = (how: "buy" | "order") => void run(() => getFabric(how, forProject ?? null, refId, w, h), () => tp(how === "order" ? "orderedToast" : "boughtToast", { what, colour: label }));
  return (
    <span className={s.buy}>
      <select className={cx(ui.input, s.size)} aria-label={t("pieceToBuy")} value={size} onChange={(e) => setSize(e.target.value)} data-testid="piece-size">
        {choices.map((c) => <option key={c} value={c}>{c.replace("x", " × ")} {t("cm")}</option>)}
      </select>
      {list && <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => void run(() => wantFabric(refId, w, h), () => t("listedToast", { colour: `${label}, ${what}` }))} title={t("listPiece")} aria-label={t("listPiece")} data-testid="fabric-list"><Icon name="cart" size={14} /></button>}
      <GetButtons onBuy={() => get("buy")} onOrder={() => get("order")} />
    </span>
  );
}

/** A piece on the list by hand: its size, Bought / Ordered, ⋯ off the list. */
export function FabricWanted({ want, label, canEdit }: { want: FabricWant; label: string; canEdit: boolean }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const run = useChange();
  const what = `${want.w} × ${want.h} ${t("cm")}`;
  const get = (how: "buy" | "order") => void run(() => getFabric(how, null, want.ref, want.w, want.h, want.id), () => tp(how === "order" ? "orderedToast" : "boughtToast", { what, colour: label }));
  return (
    <span className={s.buy}>
      <span className={s.wanted}><Icon name="cart" size={13} />{what}</span>
      {canEdit && <GetButtons onBuy={() => get("buy")} onOrder={() => get("order")} />}
      {canEdit && <Dropdown className={home.more} title={tp("moreFor", { name: label })} label="⋯" items={[{ label: tp("removeFromList"), onClick: () => void run(() => unwant(want.id), () => t("unlistedToast", { colour: label })) }]} />}
    </span>
  );
}

/** A Shopping view's row: what it says about the colour (lacks, on the list) on the left, the controls on the right. */
export function ShopLine({ info, children }: { info: ReactNode; children: ReactNode }) {
  return (
    <div className={s.line} data-testid="shop-row">
      <span className={s.info}>{info}</span>
      <span className={s.controls}>{children}</span>
    </div>
  );
}

/** What's to buy of a colour, in the shop's unit: skeins; packs, beads (by tens) or grams (by fives). */
export function needIn(unit: WantUnit, x: { skeins?: number; packs?: number; beads?: number } | undefined): number {
  if (!x) return 0;
  if (unit === "skeins") return x.skeins ?? 0;
  if (unit === "packs") return x.packs ?? 0;
  if (unit === "loose") return Math.ceil((x.beads ?? 0) / 10) * 10;
  return Math.ceil((x.beads ?? 0) / PRECIOSA_SIZES[DEFAULT_PRECIOSA_SIZE] / 5) * 5;
}

/**
 * A colour's row in the Shopping view (BACKLOG B61): what projects lack of it and for whom, or that it's on the list;
 * what's on its way; the amount to buy and Bought / Ordered.
 */
export function ShopRow({ refId, kind, lacks, need, projects, coming, canEdit }: { refId: string; kind: "thread" | "bead"; lacks: number; need: number; projects: string[]; coming: ThreadStash | BeadStash | undefined; canEdit: boolean }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const wants = useWants();
  const e = libraryColor(refId);
  const label = e ? `${e.brand} ${e.code}` : refId;
  const listed = wants.items?.has(wantId(refId));
  const amount = kind === "thread" ? t("amount_metre", { n: Math.round(lacks * 10) / 10 }) : t("amount_bead", { n: Math.ceil(lacks) });
  return (
    <ShopLine info={<>
      {lacks > 0 && <b>{tp("shortN", { n: amount })}</b>}
      <ForProjects names={projects.map((n) => `«${n}»`)} />
      {listed && <span>{tp("onYourList")}</span>}
    </>}>
      {coming && <Coming item={coming} label={label} canEdit={canEdit} />}
      <ColourToBuy refId={refId} kind={kind} need={need} canEdit={canEdit} />
    </ShopLine>
  );
}

/**
 * Atop the Shopping view: it says amounts here are what's bought (not what's there), and the list shows what matters —
 * what projects lack, what's on the list or on its way — or the whole catalogue.
 */
export function ShopBar({ whole, onWhole, count }: { whole: boolean; onWhole: (on: boolean) => void; count: number }) {
  const t = useTranslations("stash");
  return (
    <div className={s.bar} data-testid="shop-bar">
      <Icon name="cart" size={15} />
      <span className={s.barText}>{t("shopHint")}</span>
      <span className={cx(ui.seg, s.scope)} role="group" aria-label={t("shopScope")}>
        <button type="button" className={cx(!whole && ui.on)} aria-pressed={!whole} onClick={() => onWhole(false)} data-testid="shop-needed">{t("shopNeeded", { n: count })}</button>
        <button type="button" className={cx(whole && ui.on)} aria-pressed={whole} onClick={() => onWhole(true)} data-testid="shop-whole">{t("shopWhole")}</button>
      </span>
    </div>
  );
}

/**
 * A fabric's row in the Shopping view: the projects that lack a piece of it (and how big), pieces on the list, pieces
 * on their way; a size, then Bought / Ordered — for the one project that lacks it, else for none.
 */
export function FabricShopRow({ refId, label, lacking, wanted, coming, canEdit }: { refId: string; label: string; lacking: { project: string; name: string; w: number; h: number }[]; wanted: FabricWant[]; coming: FabricStash[]; canEdit: boolean }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const first = lacking[0];
  return (
    <ShopLine info={<>
      {first && <b>{tp("shortN", { n: t("badgePieces", { n: lacking.length }) })}</b>}
      <ForProjects names={lacking.map((l) => `«${l.name}» ${Math.ceil(l.w)} × ${Math.ceil(l.h)}`)} />
    </>}>
      {coming.map((p) => <Coming key={p.id} item={p} label={label} canEdit={canEdit} />)}
      {wanted.map((w) => <FabricWanted key={w.id} want={w} label={label} canEdit={canEdit} />)}
      <FabricToBuy key={first ? `${first.project}:${first.w}x${first.h}` : "any"} refId={refId} label={label} size={first ? cutsFor(first.w, first.h)[0] : undefined} forProject={lacking.length === 1 ? first!.project : undefined} canEdit={canEdit} />
    </ShopLine>
  );
}

/**
 * Whom it's for, in one line whatever their number: the first, the rest as +N — all of them on hover (as a project's
 * materials say who got a colour first, B46). Keeps every row's controls in their place.
 */
function ForProjects({ names }: { names: string[] }) {
  const t = useTranslations("stash");
  if (!names.length) return null;
  return (
    <span className={s.for} title={t("forNames", { names: names.join(", ") })} data-testid="for-projects">
      <span className={s.forName}>{t("forNames", { names: names[0]! })}</span>
      {names.length > 1 && <span className={s.forMore}>+{names.length - 1}</span>}
    </span>
  );
}
