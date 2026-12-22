"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { StatusDot, Tag, type DotKind } from "../kit";
import type { useThreadList } from "./useThreadList";
import type { InventoryView, Item } from "@/core/catalog/inventoryView";
import s from "./threadList.module.css";
import { shownName } from "@/core/labels/colourLabel";

/**
 * Colours in one of two views: a gallery of big swatches, or a compact list (one line each). A bead's swatch is
 * round; your own have a dot. Picking one shows it (its panel). Only the rows in view are drawn (`useWindowed`): a
 * whole catalogue is thousands.
 */
export function ThreadListView<I extends Item<unknown>>({ items, view, picked, onPick, onOpen, onDuplicate, swatchClass, title, tag, stash, dot, head, controls, note, behaviour: b }: {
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
  /** Its status against the projects (stitching); else the stash mark. */
  dot?: (i: I) => { kind: DotKind; label: string } | null;
  /** A head over the compact list's rows. */
  head?: ReactNode;
  /** What the list does (useThreadList). */
  behaviour: ReturnType<typeof useThreadList<I>>;
  /** In the list: the item's stash, with its buttons, beside its name (instead of the words). */
  controls?: (i: I) => ReactNode;
  note?: (i: I) => string;
}) {
  const t = useTranslations("threadsPage");
  const tp = useTranslations("projectsPage");
  const { list, from, to, padding, codeOf, pick, move } = b;
  const withControls = view === "compact" && !!controls;
  // of one brand only, its name in every row says nothing
  const showBrand = items.some((i) => i.entry.brand !== items[0]!.entry.brand);
  return (
    <>
    {withControls && head}
    <ul ref={list} className={cx(s.list, s[view], withControls && head !== undefined && s.headed)} style={padding} data-testid="thread-list" data-view={view} onKeyDown={move}>
      {items.slice(from, to).map((i) => {
        const e = i.entry, has = stash?.(i) ?? null, mark = view === "gallery" ? dot?.(i) : null;
        return (
          <li key={e.id} className={cx(s.row, withControls && s.withControls)} data-row
            // anywhere on the row shows it — but on − and + (and just beside them)
            onClick={withControls ? (ev) => !(ev.target as Element).closest("button, [role=group], input, label") && onPick(i) : undefined}>
            <button type="button" className={cx(s.item, picked === e.id && s.on)} onClick={(ev) => pick(ev, i)} onDoubleClick={onOpen ? () => onOpen(i) : undefined} aria-label={t("show", { brand: e.brand, code: e.code })} aria-current={picked === e.id || undefined} data-colour={e.id}>
              <span className={cx(s.swatch, e.kind === "bead" && s.round, swatchClass?.(i))} style={{ backgroundColor: e.hex }} />
              {view === "gallery" && (mark ? <StatusDot kind={mark.kind} label={mark.label} className={s.dot} testId="stash-mark" />
                : !dot && has && <span className={s.stashMark} title={t("inStash", { amount: has })} data-testid="stash-mark"><Icon name="spool" size={13} /></span>)}
              <span className={s.text}>
                <b>
                  <span data-copy className={s.code} title={tp("copyCode", { code: codeOf(i) })}>{title ? title(i) : e.code}</span>
                  {!!i.own && <span className={s.mine} title={t("yours")} aria-label={t("yours")} data-testid="own-mark" />}
                  {tag?.(i) && <Tag className={s.tag} testId="item-tag">{tag(i)}</Tag>}
                </b>
                {shownName(e) ? <span className={s.name} title={withControls ? e.name : undefined}>{e.name}</span>
                  // in the gallery the line stays, empty: every card the same height
                  : view === "gallery" && <span className={s.name} aria-hidden>{"\u00a0"}</span>}
                {has && view === "compact" && !withControls && <small className={s.stashAmount} title={t("inStash", { amount: has })} data-testid="stash-mark">{has}</small>}
                {!title && (!withControls || showBrand) && <small className={s.brand}>{e.brand}</small>}
              </span>
            </button>
            {withControls && note?.(i) && <small className={s.rowNote} title={note(i)} data-testid="row-note">{note(i)}</small>}
            {withControls && controls!(i)}
            {onDuplicate && <button type="button" className={s.duplicate} onClick={() => onDuplicate(i)} title={t("duplicateOne", { code: e.code })} aria-label={t("duplicateOne", { code: e.code })}>⧉</button>}
          </li>
        );
      })}
    </ul>
    </>
  );
}

/** The hatched look of a swatch whose colour isn't known yet. */
export const UNKNOWN_SWATCH = s.unknown;
