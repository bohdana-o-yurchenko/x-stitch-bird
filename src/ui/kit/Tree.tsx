"use client";

import { useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from "react";
import { cx } from "./cx";
import { useUnfold } from "./ground";
import { IconButton } from "./IconButton";
import { MoreMenu } from "./Menu";
import { motion, unfolding, useGlide } from "./motion";
import { scrollerOf } from "./scroller";
import { Waiting } from "./Spinner";
import s from "./tree.module.css";

export interface TreeNode {
  key: string;
  label: ReactNode;
  /** A quiet word after the label. */
  note?: ReactNode;
  /** A quiet number at the row's end. */
  count?: ReactNode;
  disabled?: boolean;
  /** The one shown now (`aria-current`). */
  current?: boolean;
  onSelect: () => void;
  /** Its ⋯ (rename, delete), drawn while it is chosen. Given whether it is chosen or not: every row keeps the place for it, so nothing moves. */
  more?: Pick<Parameters<typeof MoreMenu>[0], "label" | "of" | "items" | "testId">;
  /** Its ✕, always there: takes it out of the list (put `Moving` round the tree: the row then leaves by itself). */
  drop?: { label: string; onClick: () => void };
  /** One level under it; folded away unless `open`. */
  branches?: readonly TreeNode[];
  open?: boolean;
  /** The branches' name for screen readers. */
  branchesLabel?: string;
  branchesTestId?: string;
  testId?: string;
  /** More attributes on the row's button (`data-group`…). */
  data?: Record<`data-${string}`, string>;
}

const ROWS = "button[data-tree-row]";

/** ↑ ↓ Home End move between the rows that show. */
function arrows(e: KeyboardEvent<HTMLElement>) {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>(ROWS)].filter((el) => !el.closest("[inert]") && !el.matches(":disabled") && el.offsetParent !== null);
  const i = all.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  e.preventDefault();
  const next = e.key === "Home" ? all[0] : e.key === "End" ? all[all.length - 1] : all[(i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length];
  next?.focus();
}

/** The choice pressed stays where it is while the open one folds and its own unfolds: what scrolls goes along (a side panel, a list in a pop-up; never the page). */
function useStay(tree: RefObject<HTMLElement | null>, open: string) {
  const pressed = useRef<{ el: Element; at: number } | null>(null), was = useRef(open);
  useLayoutEffect(() => {
    const p = pressed.current;
    if (open === was.current) return;
    was.current = open;
    pressed.current = null;
    if (!p?.el.isConnected || !tree.current) return;
    const nav = tree.current, box = scrollerOf(nav), off = new AbortController();
    if (box === document.scrollingElement) return;
    let frame = 0;
    const step = () => {
      const by = p.el.getBoundingClientRect().top - p.at;
      if (Math.abs(by) >= 0.5) box.scrollTop += by;
      if (unfolding(nav)) frame = requestAnimationFrame(step);
      else off.abort();
    };
    // scrolled by hand: it is the hand's
    off.signal.addEventListener("abort", () => cancelAnimationFrame(frame));
    for (const by of ["wheel", "touchmove"]) box.addEventListener(by, () => off.abort(), { passive: true, signal: off.signal });
    step();
    return () => off.abort();
  }, [open, tree]);
  return (e: MouseEvent) => {
    const el = (e.target as Element).closest(ROWS);
    pressed.current = el && { el, at: el.getBoundingClientRect().top };
  };
}

function Row({ node, branch, size }: { node: TreeNode; branch?: boolean; size: "md" | "lg" }) {
  const hasBranches = !!node.branches?.length;
  const fold = useUnfold(!!node.open);
  const row = (
    <div className={s.row} data-move={branch ? undefined : node.key}>
      <button type="button" data-tree-row className={cx(s.item, motion.tint, branch && s.branch, node.current ? s.on : node.branches?.some((b) => b.current) && s.in)} aria-current={node.current || undefined}
        aria-expanded={hasBranches ? !!node.open : undefined} disabled={node.disabled} onClick={node.onSelect} data-testid={node.testId} {...node.data}>
        <span data-label={typeof node.label === "string" ? node.label : undefined}>{node.label}</span>
        {node.note && <em>{node.note}</em>}
        {node.count !== undefined && <small>{node.count}</small>}
      </button>
      {node.more && node.current && <span className={s.more}><MoreMenu {...node.more} /></span>}
      {node.drop && <span className={s.more}><IconButton icon="x" size={size === "lg" ? "md" : "sm"} variant="quiet" {...node.drop} /></span>}
    </div>
  );
  if (!hasBranches) return row;
  return (
    <div>
      {row}
      {/* always there, folded away unless open: opening and closing slide */}
      <div ref={fold} className={cx(motion.unfold, node.open && motion.unfolded)} inert={!node.open}>
        <div role="group" className={s.series} aria-label={node.branchesLabel} data-testid={node.open ? node.branchesTestId : undefined}>
          {node.branches!.map((b) => <Row key={b.key} node={b} branch size={size} />)}
        </div>
      </div>
    </div>
  );
}

/**
 * A column of choices — brands and their series, the questions of the help — the chosen one tinted, a choice's branches sliding
 * open under it. A navigation: each row is a button; ↑ ↓ move between the rows. The words stand in line with what is over the
 * tree, the tints go 12 px past them. `{ head }`: a name over the rows under it. `waiting`: they aren't here yet.
 * `menu`: in a pop-up — a column on any screen, a long name on two lines, not cut.
 * `filters`: over the whole column, above the rows (`common/QuickFilters`).
 */
export function Tree({ nodes, label, filters, waiting, size = "md", menu, children, className, testId }: { nodes: readonly (TreeNode | { key: string; head: ReactNode })[]; label: string; filters?: ReactNode; waiting?: boolean; /** lg 48: touch. */ size?: "md" | "lg"; menu?: boolean; /** Under the rows (notes). */ children?: ReactNode; className?: string; testId?: string }) {
  const tree = useRef<HTMLElement>(null);
  useGlide(tree);
  const press = useStay(tree, nodes.flatMap((n) => ("head" in n || !n.open ? [] : n.key)).join("\n"));
  return (
    <nav ref={tree} className={cx(s.tree, motion.glide, size === "lg" && s.lg, menu ? s.menu : s.wraps, nodes.some((n) => !("head" in n) && (n.more || n.drop || n.branches?.some((b) => b.more))) && s.withMore, className)} aria-label={label} aria-busy={waiting || undefined} data-testid={testId} onKeyDown={arrows} onClickCapture={press}>
      {filters && <div className={s.filters}>{filters}</div>}
      {waiting ? <Waiting height={256} /> : nodes.map((n) => ("head" in n ? <p key={n.key} className={s.head}>{n.head}</p> : <Row key={n.key} node={n} size={size} />))}
      {children}
    </nav>
  );
}
