import type { CheckItem, Project } from "./projects";

/*
 * What a project has to get besides floss, beads and fabric (premobile §1.5, §2): a one-off base got for this project
 * alone, and the checklist. Both go *to get → ordered → got it*. Nothing here is summed or booked: no stash is involved.
 */

export type ExtraState = "get" | "ordered" | "got";

export interface Extra {
  kind: "base" | "item";
  /** `"base"` for the one-off base, else the checklist item's id. */
  id: string;
  /** The item's text; the base's label (empty: the page names it from the base and count). */
  text: string;
  state: ExtraState;
}

export const stateOf = (item: Pick<CheckItem, "done" | "ordered">): ExtraState => (item.done ? "got" : item.ordered ? "ordered" : "get");

/** The one-off base first (only when got for this project alone), then the checklist as added. */
export function extrasOf(p: Pick<Project, "fabric" | "checklist">): Extra[] {
  const f = p.fabric, out: Extra[] = [];
  if (f.from === "own" && f.base) out.push({ kind: "base", id: "base", text: f.label ?? "", state: f.state ?? "get" });
  for (const i of p.checklist ?? []) out.push({ kind: "item", id: i.id, text: i.text, state: stateOf(i) });
  return out;
}

/** The one-off base at another state ("get": none kept). */
export function withBaseState(p: Project, state: ExtraState): Project {
  const fabric = { ...p.fabric };
  if (state === "get") delete fabric.state;
  else fabric.state = state;
  return { ...p, fabric };
}

/** A new checklist item's id: `chk:` and 8 of [a-z0-9]. */
export const newCheckId = (): string => `chk:${Array.from({ length: 8 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join("")}`;
