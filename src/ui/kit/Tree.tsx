"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { cx } from "./cx";
import s from "./tree.module.css";

export interface TreeNode {
  key: string;
  label: ReactNode;
  /** A muted number at the row's end. */
  count?: ReactNode;
  /** The one shown now (`aria-current`). */
  current?: boolean;
  onSelect: () => void;
  /** Buttons over the row's end, shown while pointing at it (rename, delete). */
  tools?: ReactNode;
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
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>(ROWS)].filter((el) => !el.closest("[inert]") && el.offsetParent !== null);
  const i = all.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  e.preventDefault();
  const next = e.key === "Home" ? all[0] : e.key === "End" ? all[all.length - 1] : all[(i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length];
  next?.focus();
}

function Row({ node, branch }: { node: TreeNode; branch?: boolean }) {
  const label = (
    <>
      <span>{node.label}</span>
      {node.count !== undefined && <small>{node.count}</small>}
    </>
  );
  const hasBranches = !!node.branches?.length;
  if (!node.tools && !hasBranches)
    return (
      <button type="button" data-tree-row className={cx(s.item, branch && s.branch, node.current && s.on)} aria-current={node.current || undefined} onClick={node.onSelect} data-testid={node.testId} {...node.data}>
        {label}
      </button>
    );
  return (
    <div className={s.group}>
      <div className={cx(s.item, node.current && s.on)}>
        <button type="button" data-tree-row className={s.pick} onClick={node.onSelect} aria-current={node.current || undefined} aria-expanded={hasBranches ? !!node.open : undefined} data-testid={node.testId} {...node.data}>
          {label}
        </button>
        {node.tools && <span className={s.tools}>{node.tools}</span>}
      </div>
      {hasBranches && (
        // always there, folded away unless open: opening and closing slide
        <div className={cx(s.fold, node.open && s.open)} inert={!node.open}>
          <div className={s.branches} role="group" aria-label={node.branchesLabel} data-testid={node.open ? node.branchesTestId : undefined}>
            {node.branches!.map((b) => <Row key={b.key} node={b} branch />)}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * The one tree (B64): a column of choices — brands and their series, groups of stitches — the shown one marked, a
 * choice's branches sliding open under it. A navigation: each row is a button; ↑ ↓ move between the rows.
 * `filters`: switches over the whole column, above the rows (`TreeFilters`).
 */
export function Tree({ nodes, label, filters, children, className, testId }: { nodes: readonly TreeNode[]; label: string; filters?: ReactNode; /** Under the rows (notes). */ children?: ReactNode; className?: string; testId?: string }) {
  return (
    <nav className={cx(s.tree, className)} aria-label={label} data-testid={testId} onKeyDown={arrows}>
      {filters}
      {nodes.map((n) => <Row key={n.key} node={n} />)}
      {children}
    </nav>
  );
}

/** A block of filters over a tree's column (switches), with an optional heading. */
export function TreeFilters({ title, children, testId }: { title?: string; children: ReactNode; testId?: string }) {
  return (
    <div className={s.filters} role={title ? "group" : undefined} aria-label={title} data-testid={testId}>
      {title && <span className={s.filterTitle}>{title}</span>}
      {children}
    </div>
  );
}

/** A filter's look in TreeFilters: the Switch's `className`; `empty`: it would show nothing. */
export const treeFilterClass = (empty?: boolean) => cx(s.filter, empty && s.filterEmpty);
