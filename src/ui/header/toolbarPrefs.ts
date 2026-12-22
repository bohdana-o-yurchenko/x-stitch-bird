import type { Editor } from "@/editor/createEditor";
import { readStored, writeStored } from "@/core/storedJson";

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

export const savedToolbarHide = (): ToolbarHide =>
  readStored(KEY, (v) => ({ shapes: (v as Partial<ToolbarHide> | null)?.shapes === true }));

export function setToolbarHide(ed: Editor, next: ToolbarHide) {
  ed.store.setState({ toolbarHide: next });
  writeStored(KEY, next);
}
