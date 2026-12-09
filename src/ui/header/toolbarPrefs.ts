import type { Editor } from "@/editor/createEditor";
import { local } from "@/core/storageKey";

/*
 * ☰ ▸ Toolbar (SPEC §15.25): groups of the toolbar each person can hide, remembered in this browser. Only the
 * buttons go; the tools and their shortcuts still work. Partial stitches aren't one: whether a pattern has them is
 * the pattern's own (This pattern uses, SPEC §15.63) — an older stored "partials" is ignored.
 */
export interface ToolbarHide {
  /** Line, rectangle outline, filled rectangle, fill area. */
  shapes: boolean;
}

export const SHOW_ALL: ToolbarHide = { shapes: false };
const KEY = "toolbar";

export function savedToolbarHide(): ToolbarHide {
  try {
    const v = JSON.parse(local.get(KEY) || "{}") as Partial<ToolbarHide>;
    return { shapes: v.shapes === true };
  } catch {
    return SHOW_ALL;
  }
}

export function setToolbarHide(ed: Editor, next: ToolbarHide) {
  ed.store.setState({ toolbarHide: next });
  try {
    local.set(KEY, JSON.stringify(next));
  } catch {
    // private mode: the choice just isn't remembered
  }
}
