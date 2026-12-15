"use client";

import { useMemo, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { copyText } from "@/platform/files";
import { showToast } from "../common/PageToast";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { Tag } from "../kit";
import type { InventoryView, Item } from "./inventoryView";
import s from "./threadList.module.css";
import { useWindowed } from "./useWindowed";

/**
 * Colours in one of two views: a gallery of big swatches, or a compact list (one line each). A bead's swatch is
 * round; your own have a dot. Picking one shows it (its panel). Only the rows in view are drawn (`useWindowed`): a
 * whole catalogue is thousands.
 */
export function ThreadList<I extends Item<unknown>>({ items, view, picked, onPick, onOpen, onDuplicate, swatchClass, title, tag, stash, controls, copy }: {
  items: readonly I[];
  view: InventoryView;
  picked?: string | null;
  onPick: (i: I) => void;
  /** A double click: picked and taken at once (a picker). */
  onOpen?: (i: I) => void;
  /** None: no duplicate button (picking only). */
  onDuplicate?: (i: I) => void;
  /** An extra look for an item's swatch (a fabric whose colour isn't known yet). */
  swatchClass?: (i: I) => string | undefined;
  /** The bold name, where it's more than the code (a fabric: its article and colour) — then no brand under it. */
  title?: (i: I) => string;
  /** A word beside the name, where the item has one ("Discontinued"). */
  tag?: (i: I) => string | null;
  /** How much of it is in the stash, in words (none: not there) — a mark on the card, a column in the list. */
  stash?: (i: I) => string | null;
  /** What a click on the code copies (default: brand and code). */
  copy?: (i: I) => string;
  /** In the list: the item's stash, with its buttons, beside its name (instead of the words). */
  controls?: (i: I) => ReactNode;
}) {
  const t = useTranslations("threadsPage");
  const tp = useTranslations("projectsPage");
  const codeOf = (i: I) => copy?.(i) ?? `${i.entry.brand} ${i.entry.code}`;
  // the code clicked: copied too (the row is shown as by any click)
  const pick = (ev: MouseEvent, i: I) => {
    if ((ev.target as Element).closest("[data-copy]")) void copyText(codeOf(i)).then((ok) => ok && showToast(tp("codeCopied", { code: codeOf(i) })));
    onPick(i);
  };
  const withControls = view === "compact" && !!controls;
  const list = useRef<HTMLUListElement>(null);
  const ids = useMemo(() => items.map((i) => i.entry.id), [items]);
  const { from, to, cols, padding, reveal } = useWindowed(list, ids, `${view}${withControls}`);
  // the arrows move the pick round the grid (up and down by a row of the gallery)
  const move = (ev: KeyboardEvent<HTMLUListElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[ev.key];
    const at = picked ? ids.indexOf(picked) : -1;
    if (!step || at < 0) return;
    const next = items[at + step];
    if (!next) return;
    ev.preventDefault();
    onPick(next);
    reveal(at + step);
    ev.currentTarget.querySelector<HTMLElement>(`[data-colour="${CSS.escape(next.entry.id)}"]`)?.focus();
  };
  // of one brand only, its name in every row says nothing
  const showBrand = items.some((i) => i.entry.brand !== items[0]!.entry.brand);
  return (
    <ul ref={list} className={cx(s.list, s[view])} style={padding} data-testid="thread-list" data-view={view} onKeyDown={move}>
      {items.slice(from, to).map((i) => {
        const e = i.entry, has = stash?.(i) ?? null;
        return (
          <li key={e.id} className={cx(s.row, withControls && s.withControls)}
            // anywhere on the row shows it — but on − and + (and just beside them)
            onClick={withControls ? (ev) => !(ev.target as Element).closest("button, [role=group], input, label") && onPick(i) : undefined}>
            <button type="button" className={cx(s.item, picked === e.id && s.on)} onClick={(ev) => pick(ev, i)} onDoubleClick={onOpen ? () => onOpen(i) : undefined} aria-label={t("show", { brand: e.brand, code: e.code })} aria-current={picked === e.id || undefined} data-colour={e.id}>
              <span className={cx(s.swatch, e.kind === "bead" && s.round, swatchClass?.(i))} style={{ backgroundColor: e.hex }} />
              {has && view === "gallery" && <span className={s.stashMark} title={t("inStash", { amount: has })} data-testid="stash-mark"><Icon name="spool" size={13} /></span>}
              <span className={s.text}>
                <b>
                  <span data-copy className={s.code} title={tp("copyCode", { code: codeOf(i) })}>{title ? title(i) : e.code}</span>
                  {!!i.own && <span className={s.mine} title={t("yours")} aria-label={t("yours")} data-testid="own-mark" />}
                  {tag?.(i) && <Tag className={s.tag} testId="item-tag">{tag(i)}</Tag>}
                </b>
                {e.name && e.name !== e.code ? <span className={s.name} title={withControls ? e.name : undefined}>{e.name}</span>
                  // in the gallery the line stays, empty: every card the same height
                  : view === "gallery" && <span className={s.name} aria-hidden>{"\u00a0"}</span>}
                {has && view === "compact" && !withControls && <small className={s.stashAmount} title={t("inStash", { amount: has })} data-testid="stash-mark">{has}</small>}
                {!title && (!withControls || showBrand) && <small className={s.brand}>{e.brand}</small>}
              </span>
            </button>
            {withControls && controls!(i)}
            {onDuplicate && <button type="button" className={s.duplicate} onClick={() => onDuplicate(i)} title={t("duplicateOne", { code: e.code })} aria-label={t("duplicateOne", { code: e.code })}>⧉</button>}
          </li>
        );
      })}
    </ul>
  );
}

/** The hatched look of a swatch whose colour isn't known yet. */
export const UNKNOWN_SWATCH = s.unknown;
