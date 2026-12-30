"use client";

import type { ReactNode } from "react";
import { cx, Icon, useGround, type IconName } from "../kit";
import s from "./sidePanel.module.css";

/**
 * The panel at a side of the window: left, the thing the page is of or the list to choose from; right, what is chosen. It
 * stays while the page scrolls, and scrolls by itself when it is taller. What is in it stands in `PanelPart`s, as far from
 * the window's side as every page. `size`: slim 276 (a list to choose from) · wide 372 (only on the right). `over`: under
 * 1240 px the right one lies over the list, while `open`: it comes out of its edge and goes back into it. `stack`: under 920 px it stands on top of the page, as wide as it (a
 * project, the stats, the account). Beside a list (`ListPage`) — `strip`: under 920 px the left one is a strip that stays at the
 * top of the page while it scrolls; `row`: under 1240 px the right one lies over the list, its parts beside one another, without a ground.
 */
export function SidePanel({ label, side = "left", size, over, stack, strip, row, open = true, children, className, testId }: {
  /** Its name for screen readers. */
  label: string;
  side?: "left" | "right";
  size?: "slim" | "wide";
  over?: boolean;
  stack?: boolean;
  strip?: boolean;
  row?: boolean;
  open?: boolean;
  children: ReactNode;
  /** Layout only. */
  className?: string;
  testId?: string;
}) {
  const [ground] = useGround<HTMLElement>(side, { off: !over });
  return (
    <aside ref={ground} className={cx(s.panel, side === "right" && s.right, size && s[size], over && s.over, stack && s.stack, strip && s.strip, row && s.row, over && !open && s.shut, className)} aria-label={label} data-list-strip={strip || undefined} data-testid={testId}>{children}</aside>
  );
}

/**
 * A part of the panel. A short line stands between two of them; `ground`: it has a ground of its own (the status, the sums,
 * a filter), which needs no line — it goes 12 px out of the words' edge. `tight`: one card of several, closer to the next.
 * In a phone's sheet the same parts, by `PanelParts`.
 */
export const PanelPart = ({ ground, tight, children, className, testId }: { ground?: boolean; tight?: boolean; children: ReactNode; className?: string; testId?: string }) => (
  <div className={cx(s.part, ground && s.ground, tight && s.tight, className)} data-testid={testId}>{children}</div>
);

/** The panel's parts in a sheet: without the panel's edge. */
export const PanelParts = ({ children }: { children: ReactNode }) => <div className={s.sheet}>{children}</div>;

/** The name of a part, with its sign. */
export const PanelTitle = ({ icon, children }: { icon: IconName; children: ReactNode }) => <h2 className={s.title}><Icon name={icon} />{children}</h2>;
