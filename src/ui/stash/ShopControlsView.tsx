"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { WantUnit } from "@/core/stash/wants";
import { Icon } from "../common/Icon";
import s from "./shopControls.module.css";
import { Button, Menu, Select, iconButtonClass } from "../kit";

/** The number to buy: − [n] + and the unit; typed into, Enter or leaving it saves. */
export function StepperView({ n, unit, step, label, disabled, onChange, bare }: { n: number; unit: WantUnit; step: number; label: string; disabled: boolean; onChange: (n: number) => void; bare?: boolean }) {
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

/** Bought · Ordered: the two ways a row is bought (no `onBuy`: only ordered — the Shopping views). */
export function GetButtonsView({ onBuy, onOrder, disabled }: { onBuy?: () => void; onOrder: () => void; disabled?: boolean }) {
  const t = useTranslations("projectsPage");
  return (
    <span className={s.get}>
      {onBuy && <Button size="sm" className={s.bought} disabled={disabled} onClick={onBuy} title={t("boughtTitle")} testId="bought">{t("bought")}</Button>}
      <Button size="sm" disabled={disabled} onClick={onOrder} title={t("orderedTitle")} testId="order">{t("orderIt")}</Button>
    </span>
  );
}

/** The amount to buy of a colour (read-only: the amount, or nothing). */
export function ToBuyReadOnlyView({ n, unit }: { n: number; unit: WantUnit }) {
  const tp = useTranslations("projectsPage");
  return n ? <b className={s.readOnly}>{tp(`unit_${unit}`, { n })}</b> : null;
}

/** A colour to order, in one piece: the amount and Ordered. */
export function ColourToOrderView({ stepper, buttons }: { stepper: ReactNode; buttons: ReactNode }) {
  return (
    <span className={s.buy}>
      {stepper}
      {buttons}
    </span>
  );
}

/** What's on its way of a colour or a piece: 🚚 how much · since when, Received, ⋯ Cancel the order. */
export function ComingView({ text, label, canEdit, onReceive, onCancel }: { text: string; label: string; canEdit: boolean; onReceive: () => void; onCancel: () => void }) {
  const tp = useTranslations("projectsPage");
  return (
    <span className={s.coming} data-testid="coming">
      <span className={s.comingText}><Icon name="truck" size={13} />{text}</span>
      {canEdit && (
        <>
          <Button size="sm" className={s.bought} onClick={onReceive} testId="received">{tp("received")}</Button>
          <Menu className={iconButtonClass({ kind: "more" })} title={tp("moreFor", { name: label })} label="⋯" items={[{ label: tp("cancelOrder"), onClick: onCancel }]} />
        </>
      )}
    </span>
  );
}

/** A fabric to order: a size, then Ordered — or on the list. */
export function FabricToBuyView({ choices, size, onSize, list, onList, onOrder }: { choices: string[]; size: string; onSize: (v: string) => void; list: boolean; onList: () => void; onOrder: () => void }) {
  const t = useTranslations("stash");
  return (
    <span className={s.buy}>
      <Select className={s.size} label={t("pieceToBuy")} value={size} onChange={onSize} testId="piece-size">
        {choices.map((c) => <option key={c} value={c}>{c.replace("x", " × ")} {t("cm")}</option>)}
      </Select>
      {list && <Button variant="ghost" size="sm" onClick={onList} title={t("listPiece")} aria-label={t("listPiece")} testId="fabric-list"><Icon name="cart" size={14} /></Button>}
      <GetButtonsView onOrder={onOrder} />
    </span>
  );
}

/** A piece on the list by hand: its size, Ordered, ⋯ off the list. */
export function FabricWantedView({ what, label, canEdit, onOrder, onUnlist }: { what: string; label: string; canEdit: boolean; onOrder: () => void; onUnlist: () => void }) {
  const tp = useTranslations("projectsPage");
  return (
    <span className={s.buy}>
      <span className={s.wanted}><Icon name="cart" size={13} />{what}</span>
      {canEdit && <GetButtonsView onOrder={onOrder} />}
      {canEdit && <Menu className={iconButtonClass({ kind: "more" })} title={tp("moreFor", { name: label })} label="⋯" items={[{ label: tp("removeFromList"), onClick: onUnlist }]} />}
    </span>
  );
}

/** A Shopping view's row: what it says about the colour (lacks, on the list) on the left, the controls on the right. */
export function ShopLineView({ info, children }: { info: ReactNode; children: ReactNode }) {
  return (
    <div className={s.line} data-testid="shop-row">
      <span className={s.info}>{info}</span>
      <span className={s.controls}>{children}</span>
    </div>
  );
}

/**
 * Whom it's for, in one line whatever their number: the first, the rest as +N — all of them on hover (as a project's
 * materials say who got a colour first, B46). Keeps every row's controls in their place.
 */
export function ForProjectsView({ names }: { names: string[] }) {
  const t = useTranslations("stash");
  if (!names.length) return null;
  return (
    <span className={s.for} title={t("forNames", { names: names.join(", ") })} data-testid="for-projects">
      <span className={s.forName}>{t("forNames", { names: names[0]! })}</span>
      {names.length > 1 && <span className={s.forMore}>+{names.length - 1}</span>}
    </span>
  );
}

/** A colour's row in the Shopping view: what projects lack of it and for whom, or that it's on the list; what's on its way; the amount to order. */
export function ShopRowView({ kind, lacks, projects, listed, coming, order }: { kind: "thread" | "bead"; lacks: number; projects: string[]; listed: boolean; coming: ReactNode; order: ReactNode }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const amount = kind === "thread" ? t("amount_metre", { n: Math.round(lacks * 10) / 10 }) : t("amount_bead", { n: Math.ceil(lacks) });
  return (
    <ShopLineView info={<>
      {lacks > 0 && <b>{tp("shortN", { n: amount })}</b>}
      <ForProjectsView names={projects.map((n) => `«${n}»`)} />
      {listed && <span>{tp("onYourList")}</span>}
    </>}>
      {coming}
      {order}
    </ShopLineView>
  );
}

/** A fabric's row in the Shopping view: the projects that lack a piece of it, pieces on the list, pieces on their way; a size, then Ordered. */
export function FabricShopRowView({ lacking, coming, wanted, order }: { lacking: { project: string; name: string; w: number; h: number }[]; coming: ReactNode; wanted: ReactNode; order: ReactNode }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const first = lacking[0];
  return (
    <ShopLineView info={<>
      {first && <b>{tp("shortN", { n: t("badgePieces", { n: lacking.length }) })}</b>}
      <ForProjectsView names={lacking.map((l) => `«${l.name}» ${Math.ceil(l.w)} × ${Math.ceil(l.h)}`)} />
    </>}>
      {coming}
      {wanted}
      {order}
    </ShopLineView>
  );
}
