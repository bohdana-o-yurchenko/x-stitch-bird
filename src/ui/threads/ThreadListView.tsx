"use client";

import { Fragment, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cx } from "../common/widgets";
import { MaterialTile, type TileSign } from "../common/MaterialTile";
import { Icon, Tag } from "../kit";
import type { DotKind } from "@/core/stash/coverage";
import type { useThreadList } from "./useThreadList";
import type { InventoryView, Item } from "@/core/catalog/inventoryView";
import s from "./threadList.module.css";
import { shownName } from "@/core/labels/colourLabel";
import { listStyles } from "../common/materialsStyles";
import { rowStyles } from "../common/materialRowStyles";

/** Against the projects: covered, on its way, short; in the stash and nothing needs it. */
const SIGN: Record<DotKind, TileSign> = { ok: "check", way: "truck", miss: "alert", free: "spool" };

/** What a list's own row is told: its words, whether it's picked, and how it picks and copies. */
export interface RowAt {
  code: string;
  /** What the ⋯ is named for: with the brand where the list has more than one. */
  menuName: string;
  name: string;
  mark?: ReactNode;
  on: boolean;
  onPick: () => void;
  copy: { press: () => void; title: string };
  data: Record<`data-${string}`, string>;
}

/**
 * Colours in one of two views: a gallery of big swatches, or a compact list (one line each). A bead's swatch is
 * round; your own have a dot. Picking one shows it (its panel). Only the rows in view are drawn (`useWindowed`): a
 * whole catalogue is thousands.
 */
export function ThreadListView<I extends Item<unknown>>({ items, view, picked, onPick, onOpen, onDuplicate, swatchClass, title, tag, stash, dot, row, behaviour: b }: {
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
  /** What the list does (useThreadList). */
  behaviour: ReturnType<typeof useThreadList<I>>;
  row?: (i: I, line: number, at: RowAt) => ReactNode;
}) {
  const t = useTranslations("threadsPage");
  const tp = useTranslations("projectsPage");
  const { list, from, to, padding, codeOf, pick, move } = b;
  // of one brand only, its name in every row says nothing
  const showBrand = items.some((i) => i.entry.brand !== items[0]!.entry.brand);
  if (view === "compact" && row) return (
    <ul ref={list} className={rowStyles.list} style={padding} data-testid="thread-list" data-view={view} onKeyDown={move}>
      {b.rows.slice(from, to).map(({ item: i, line }) => {
        const e = i.entry;
        return (
          <Fragment key={`${e.id}:${line}`}>
            {row(i, line, {
              code: e.code,
              menuName: showBrand ? `${e.brand} ${e.code}` : e.code,
              // the brand where the list has more than one
              name: [shownName(e) ? e.name : "", showBrand ? e.brand : ""].filter(Boolean).join(", "),
              mark: i.own ? <span className={listStyles.mine} title={t("yours")} aria-label={t("yours")} data-testid="own-mark" /> : undefined,
              on: picked === e.id,
              onPick: () => onPick(i),
              copy: { press: () => b.copyOf(i), title: tp("copyCode", { code: codeOf(i) }) },
              data: { "data-colour": e.id },
            })}
          </Fragment>
        );
      })}
    </ul>
  );
  return (
    <>
    <ul ref={list} className={cx(s.list, s[view])} style={padding} data-testid="thread-list" data-view={view} onKeyDown={move}>
      {items.slice(from, to).map((i) => {
        const e = i.entry, has = stash?.(i) ?? null;
        if (view === "gallery") {
          const mark = dot?.(i), word = tag?.(i);
          return (
            <li key={e.id}>
              <MaterialTile hex={e.hex} round={e.kind === "bead"} cloth={!!swatchClass} unknown={!!swatchClass?.(i)} code={title ? title(i) : e.code} title={shownName(e) ? e.name : ""}
                name={t("show", { brand: e.brand, code: e.code })} data={{ "data-colour": e.id }}
                sign={mark ? { icon: SIGN[mark.kind], label: mark.label } : !dot && has ? { icon: "spool", label: t("inStash", { amount: has }) } : null}
                tag={i.own ? { text: t("yours"), testId: "own-mark" } : word ? { text: word, testId: "item-tag" } : null}
                on={picked === e.id} onPick={() => onPick(i)} onOpen={onOpen && (() => onOpen(i))} />
            </li>
          );
        }
        return (
          <li key={e.id} className={s.row} data-row>
            <button type="button" data-testid="colour-item" className={cx(s.item, picked === e.id && s.on)} onClick={(ev) => pick(ev, i)} onDoubleClick={onOpen ? () => onOpen(i) : undefined} aria-label={t("show", { brand: e.brand, code: e.code })} aria-current={picked === e.id || undefined} data-colour={e.id}>
              <span className={cx(s.swatch, e.kind === "bead" && s.round, swatchClass?.(i))} style={{ backgroundColor: e.hex }} />
              <span className={s.text}>
                <b>
                  <span data-copy className={s.code} title={tp("copyCode", { code: codeOf(i) })}>{title ? title(i) : e.code}</span>
                  {!!i.own && <span className={listStyles.mine} title={t("yours")} aria-label={t("yours")} data-testid="own-mark" />}
                  {tag?.(i) && <Tag className={s.tag} testId="item-tag">{tag(i)}</Tag>}
                </b>
                {shownName(e) && <span className={s.name}>{e.name}</span>}
                {has && <small className={s.stashAmount} title={t("inStash", { amount: has })} data-testid="stash-mark">{has}</small>}
                {!title && <small className={s.brand}>{e.brand}</small>}
              </span>
            </button>
            {onDuplicate && <button type="button" data-testid="colour-duplicate" className={s.duplicate} onClick={() => onDuplicate(i)} title={t("duplicateOne", { code: e.code })} aria-label={t("duplicateOne", { code: e.code })}><Icon name="duplicate" size="sm" /></button>}
          </li>
        );
      })}
    </ul>
    </>
  );
}
