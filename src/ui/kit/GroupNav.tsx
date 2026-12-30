"use client";

import { useLayoutEffect, useRef, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "./cx";
import { motion, useGlide } from "./motion";
import { Roll } from "./Roll";
import { rowKeys } from "./rowKeys";
import { scrollerOf } from "./scroller";
import s from "./groupNav.module.css";

export interface GroupName {
  key: string;
  title: string;
  /** None: not known yet, the name is in its place. */
  count?: number;
  /** A line under it: what the group means. */
  hint?: string;
  sign?: ReactNode;
  /** Something is dragged onto it · what is dragged is of this group: not a new place. */
  over?: boolean;
  own?: boolean;
  drop?: Pick<HTMLAttributes<HTMLElement>, "onDragOver" | "onDrop">;
}

const keys = rowKeys("button");
/** Kept clear round the chosen name in a list that scrolls. */
const ROOM = 12;

/**
 * The names of a list's groups, in the panel at its left (a slim `SidePanel strip`): a press leads to the group, the one
 * being read is tinted (`current`), what is dragged in the list is dropped on a name. They never move. With signs a name has
 * a line under it and is 72 high, down to 44 in a low window; without (designers) it is 40, and a long list scrolls by itself.
 * Under 920 px a strip: four in a row, or, without signs, one row that scrolls.
 */
export function GroupNav({ names, current, dragging, label, onPick, testId }: { names: readonly GroupName[]; current: string | null; dragging?: boolean; label: string; onPick: (key: string) => void; testId?: string }) {
  const nav = useRef<HTMLElement>(null);
  useGlide(nav);
  // the chosen one stays in view, as little as it takes; the page itself is never scrolled for it
  useLayoutEffect(() => {
    const root = nav.current!, show = () => {
      const el = root.querySelector<HTMLElement>("[aria-current]"), box = el && scrollerOf(el);
      if (!el || !box || (box !== root && box !== root.parentElement)) return;
      const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      const by = (from: number, to: number, start: number, end: number) => (from < start ? from - start - ROOM : to > end ? to - end + ROOM : 0);
      box.scrollTop += by(a.top, a.bottom, b.top, b.bottom);
      box.scrollLeft += by(a.left, a.right, b.left, b.right);
    };
    show();
    // the panel has become a strip, or a strip the panel
    const sizes = new ResizeObserver(show);
    sizes.observe(root);
    return () => sizes.disconnect();
  }, [current]);
  const signs = names.some((n) => n.sign);
  return (
    <nav ref={nav} className={cx(s.nav, motion.glide, signs ? s.signs : s.plain, dragging && s.dragging)} aria-label={label} data-group-nav data-testid={testId} onKeyDown={keys}>
      {names.map((n) => (
        <button key={n.key} type="button" className={cx(s.name, motion.tint, n.over && s.over, n.own && s.own)} aria-current={n.key === current || undefined} title={signs ? undefined : n.title} data-key={n.key} onClick={() => onPick(n.key)} {...n.drop}>
          {n.sign && <span className={s.sign}>{n.sign}</span>}
          <b><span>{n.title}</span>{n.count !== undefined && <small><Roll text={n.count} /></small>}</b>
          {n.hint && <span className={s.hint}>{n.hint}</span>}
        </button>
      ))}
    </nav>
  );
}
