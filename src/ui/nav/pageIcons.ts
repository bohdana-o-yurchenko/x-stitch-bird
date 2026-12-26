import type { PageId } from "@/core/nav/pages";
import type { IconName } from "../kit";

/** A page's sign, where the pages are a list (the editor's menus). */
export const PAGE_ICONS: Partial<Record<PageId, IconName>> = {
  patterns: "grid", projects: "hoop", myStats: "stats", threads: "spool", beads: "bead", fabrics: "cloth", stitches: "stitch", check: "checks",
  account: "me", usage: "pulse", access: "lock",
};
