"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "./cx";
import { useUnfold } from "./ground";
import { MoreMenu } from "./Menu";
import { motion, useGlide } from "./motion";
import { Waiting } from "./Spinner";
import s from "./tree.module.css";

export interface TreeNode {
  key: string;
  label: ReactNode;
  /** A quiet number at the row's end. */
  count?: ReactNode;
  disabled?: boolean;
  /** The one shown now (`aria-current`). */
  current?: boolean;
  onSelect: () => void;
  /** Its ⋯ (rename, delete), drawn while it is chosen. Given whether it is chosen or not: every row keeps the place for it, so nothing moves. */
  more?: Pick<Parameters<typeof MoreMenu>[0], "label" | "of" | "items" | "testId">;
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

function Row({ node, branch }: { node: TreeNode; branch?: boolean }) {
  const hasBranches = !!node.branches?.length;
  const fold = useUnfold(!!node.open);
  const row = (
    <div className={s.row}>
      <button type="button" data-tree-row className={cx(s.item, motion.tint, branch && s.branch, node.current ? s.on : node.branches?.some((b) => b.current) && s.in)} aria-current={node.current || undefined}
        aria-expanded={hasBranches ? !!node.open : undefined} disabled={node.disabled} onClick={node.onSelect} data-testid={node.testId} {...node.data}>
        <span>{node.label}</span>
        {node.count !== undefined && <small>{node.count}</small>}
      </button>
      {node.more && node.current && <span className={s.more}><MoreMenu {...node.more} /></span>}
    </div>
  );
  if (!hasBranches) return row;
  return (
    <div>
      {row}
      {/* always there, folded away unless open: opening and closing slide */}
      <div ref={fold} className={cx(motion.unfold, node.open && motion.unfolded)} inert={!node.open}>
        <div role="group" className={s.series} aria-label={node.branchesLabel} data-testid={node.open ? node.branchesTestId : undefined}>
          {node.branches!.map((b) => <Row key={b.key} node={b} branch />)}
        </div>
      </div>
    </div>
  );
}

/**
 * A column of choices — brands and their series, the questions of the help — the chosen one tinted, a choice's branches sliding
 * open under it. A navigation: each row is a button; ↑ ↓ move between the rows. The words stand in line with what is over the
 * tree, the tints go 12 px past them. `{ head }`: a name over the rows under it. `waiting`: they aren't here yet.
 * `filters`: over the whole column, above the rows (`common/QuickFilters`).
 */
export function Tree({ nodes, label, filters, waiting, size = "md", children, className, testId }: { nodes: readonly (TreeNode | { key: string; head: ReactNode })[]; label: string; filters?: ReactNode; waiting?: boolean; /** lg 48: touch. */ size?: "md" | "lg"; /** Under the rows (notes). */ children?: ReactNode; className?: string; testId?: string }) {
  const tree = useRef<HTMLElement>(null);
  useGlide(tree);
  return (
    <nav ref={tree} className={cx(s.tree, motion.glide, size === "lg" && s.lg, nodes.some((n) => !("head" in n) && (n.more || n.branches?.some((b) => b.more))) && s.withMore, className)} aria-label={label} aria-busy={waiting || undefined} data-testid={testId} onKeyDown={arrows}>
      {filters && <div className={s.filters}>{filters}</div>}
      {waiting ? <Waiting height={256} /> : nodes.map((n) => ("head" in n ? <p key={n.key} className={s.head}>{n.head}</p> : <Row key={n.key} node={n} />))}
      {children}
    </nav>
  );
}
