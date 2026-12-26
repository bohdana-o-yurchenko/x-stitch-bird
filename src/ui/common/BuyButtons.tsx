"use client";

import { useTranslations } from "next-intl";
import { Button } from "../kit";
import { Icon } from "./Icon";
import s from "./buyButtons.module.css";

/** A button's action: a function, or one that says while it runs (busy) and when it's just done (✓). */
type BuyAction = (() => unknown) | { press: () => unknown; busy?: boolean; done?: boolean };

/**
 * Bought · Ordered · on the list: the ways something to get is bought. `get`: a thing to get (Bought filled);
 * `state`: a project's or the Ordering view's row (Ordered filled); `touch`: a thumb's, Ordered first.
 */
export function BuyButtons({ look, onBought, onOrdered, onList, disabled, untitled, className, testIds }: {
  look: "get" | "state" | "touch";
  onBought?: BuyAction;
  onOrdered?: BuyAction;
  /** Onto the shopping list: the cart, before the rest. */
  onList?: () => void;
  disabled?: boolean;
  /** No hover text saying what Bought and Ordered do. */
  untitled?: boolean;
  /** Ordered's place in its row. */
  className?: string;
  testIds?: { bought?: string; order?: string; list?: string };
}) {
  const t = useTranslations("projectsPage");
  const ts = useTranslations("stash");
  const ids = { bought: "bought", order: "order", list: "fabric-list", ...testIds };
  const touch = look === "touch";
  const button = (what: "bought" | "order", action: BuyAction | undefined) => {
    if (!action) return null;
    const a = typeof action === "function" ? { press: action, busy: undefined, done: false } : action;
    const bought = what === "bought";
    const primary = look === "state" ? !bought : touch && bought;
    return (
      <Button size={touch ? "lg" : "sm"} variant={primary ? "primary" : undefined} className={bought ? (look === "get" ? s.bought : undefined) : className}
        busy={a.busy} disabled={disabled} onClick={a.press} title={untitled || touch ? undefined : t(bought ? "boughtTitle" : "orderedTitle")} testId={ids[what]}>
        {a.done ? `✓ ${t(bought ? "boughtState" : "checkOrdered")}` : t(bought ? "bought" : "orderIt")}
      </Button>
    );
  };
  const bought = button("bought", onBought), order = button("order", onOrdered);
  return (
    <>
      {onList && <Button variant="ghost" size={touch ? "lg" : "sm"} onClick={onList} title={ts("listPiece")} aria-label={ts("listPiece")} testId={ids.list}><Icon name="cart" size={14} /></Button>}
      {look === "get" ? <span className={s.get}>{bought}{order}</span> : touch ? <>{order}{bought}</> : <>{bought}{order}</>}
    </>
  );
}
