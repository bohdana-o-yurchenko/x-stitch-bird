import { isEditingPhoto } from "@/core/underlay/underlay";
import type { EditorState, ToolId } from "../store/editorStore";

/** Tools that only look: usable while another window edits the pattern (SPEC §15.34). */
export const VIEW_TOOLS: ReadonlySet<string> = new Set<ToolId>(["pan", "picker", "select", "magicWand"]);

/** Why the tools wait: the image behind the chart is edited (the pointer moves it), or another window draws. */
export type ToolsWait = "image" | "window" | null;

export const toolsWait = (st: Pick<EditorState, "underlay" | "live">): ToolsWait =>
  isEditingPhoto(st.underlay) ? "image" : st.live.role === "following" || st.live.role === "takingOver" ? "window" : null;

/** Whether this tool is off meanwhile; with no `id`, what isn't a tool: undo, the mirror, the brush size. */
export const toolWaits = (why: ToolsWait, id?: ToolId): boolean => why === "image" || (why === "window" && !(id && VIEW_TOOLS.has(id)));
