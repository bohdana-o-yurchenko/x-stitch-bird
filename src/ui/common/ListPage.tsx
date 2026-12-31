"use client";

import type { CSSProperties, ReactNode } from "react";
import { cx } from "../kit";
import { frame } from "./pageFrame";
import { SidePanel } from "./SidePanel";
import s from "./listPage.module.css";

/** The columns of a page with panels at its sides, for the pages of materials too (`threads/MaterialsPage`): each scrolls by itself, the page doesn't. */
export const listColumns = { page: cx(frame.page, s.page), main: s.main, list: s.list };

/**
 * The page of a list (redesign S1-projects-web, P-designs-laptop): at the left (`nav`) the names of its groups (a `GroupNav`) or what narrows it,
 * the list under its `head`, a few things of it at the right (`aside`, `PanelPart`s). The list alone scrolls. Under 1240 px
 * what is at the right lies in a row over the list; under 920 px the names are a strip that stays at the top, and the whole
 * page scrolls; `filters`: what is at the left isn't there then, but behind a `FiltersButton` in the head. `note`: a line under the head, true for all of the list.
 */
export function ListPage({ nav, filters, navLabel, aside, asideLabel, asideTestId, asideHeight, head, note, children, testId }: {
  nav: ReactNode;
  /** `nav` is filters (`PanelPart`s), not the names of the groups. */
  filters?: boolean;
  /** The panels' names for screen readers. */
  navLabel: string;
  aside: ReactNode;
  asideLabel: string;
  asideTestId?: string;
  /** How high it is as a row, px: its place is there before what is in it, so the list isn't pushed down. */
  asideHeight: number;
  head: ReactNode;
  note?: ReactNode;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <div className={cx(frame.page, s.own)}>
      <main className={cx(s.main, s.three)} style={{ "--aside": `${asideHeight}px` } as CSSProperties} data-testid={testId}>
        <SidePanel side="left" size="slim" strip={!filters} label={navLabel} className={cx(s.names, filters && s.filters)}>{nav}</SidePanel>
        <section className={cx(s.list, s.middle)}>
          {head}
          {note}
          <div className={s.scroller} data-list-scroller><div className={s.inner}>{children}</div></div>
        </section>
        <SidePanel side="right" size="slim" row label={asideLabel} className={s.aside} testId={asideTestId}>{aside}</SidePanel>
      </main>
    </div>
  );
}
