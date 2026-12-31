"use client";

import { useEffect } from "react";
import { pageAt, type PageId } from "@/core/nav/pages";
import { pageUsage } from "@/editor/pageUsage";
import { usePathname } from "@/i18n/navigation";

/** The projects' side: its presses are counted (the editor counts its commands itself). */
const COUNTED: ReadonlySet<PageId> = new Set<PageId>(["projects", "project", "myStats", "threads", "beads", "fabrics"]);
/** What is pressed. Not a label: a press on it comes again from its own field. */
const CONTROL = "button, a, input, textarea, [role=option], [role=combobox]";

/**
 * Counts the presses on the projects' side by the controls' `data-testid` (or that of the row it opens), for the admin's Stats page (SPEC §15.109).
 * One listener for the page and its dialogs, before anyone stops the press; the pages' frames call it.
 */
export function usePressCounts() {
  const page = pageAt(usePathname());
  useEffect(() => {
    if (!page || !COUNTED.has(page)) return;
    const press = (e: MouseEvent) => {
      const id = (e.target as Element | null)?.closest?.(CONTROL)?.closest<HTMLElement>("[data-testid]")?.dataset.testid;
      if (id) pageUsage.press(page, id);
    };
    document.addEventListener("click", press, true);
    return () => document.removeEventListener("click", press, true);
  }, [page]);
  useEffect(() => {
    const hidden = () => document.visibilityState === "hidden" && pageUsage.flush();
    window.addEventListener("pagehide", pageUsage.flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pagehide", pageUsage.flush);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
}
