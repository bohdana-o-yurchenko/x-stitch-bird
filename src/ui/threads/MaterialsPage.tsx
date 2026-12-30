"use client";

import { useState, type ReactNode } from "react";
import { listColumns } from "../common/ListPage";
import { cx, Modal } from "../common/widgets";
import { PanelPart, SidePanel } from "../common/SidePanel";
import { Button } from "../kit";
import s from "./materialsPage.module.css";

/** The places of a list's tools under its head, for the pages of other folders. */
export const toolPlaces = s;

/**
 * The shape of the materials' pages (redesign S3-floss-web; Floss, Beads, Fabrics, Stitches): what narrows the list at the
 * window's left side, the list under its head, what is chosen at the right (`panel`: a `MaterialPanel`, which under 1240 px
 * lies over the list). Each column scrolls by itself.
 */
export function MaterialsPage({ filters, label, panel, children, testId }: {
  /** The quick filters and the tree of brands. */
  filters: ReactNode;
  /** The left panel's name for screen readers. */
  label: string;
  panel: ReactNode;
  /** The list's head, its tools and the list. */
  children: ReactNode;
  testId?: string;
}) {
  return (
    <div className={listColumns.page}>
      <main className={cx(listColumns.main, s.main)} data-testid={testId}>
        <SidePanel side="left" size="slim" label={label} className={s.filters}><PanelPart>{filters}</PanelPart></SidePanel>
        <section className={listColumns.list}>{children}</section>
        {panel}
      </main>
    </div>
  );
}

/** Under 920 px the left panel is behind this button of the list's, which says what is chosen in it (`chosen`). */
export function FiltersButton({ label, chosen, children }: { label: string; chosen: string | null; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className={s.filtersButton} icon="filter" aria-label={chosen ? `${label}: ${chosen}` : label} testId="materials-filters" onClick={() => setOpen(true)}>{chosen ?? label}</Button>
      {open && <Modal sheet narrow icon="filter" title={label} onClose={() => setOpen(false)}>{children}</Modal>}
    </>
  );
}
