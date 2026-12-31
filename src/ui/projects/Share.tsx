"use client";

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import type { ShareDrawData } from "@/render/share/types";
import { ShareView } from "./ShareView";
import { useShare } from "./useShare";

/*
 * Pictures to share (SPEC §15.76): *My year in stitching*, *My month in stitching* (its calendar, a picture a day) and a
 * project's progress (or *Finished!*), drawn on a canvas (render/share) in the app's colours, light — story-sized or
 * square. Each line can be left out. Saved as PNG, or handed to the phone's share sheet. Nothing is published; only what
 * the picture shows leaves the app.
 *
 * A part that doesn't fit is left out — its checkbox then says so. A part there's nothing for yet (no forecast, no
 * dates, too few days for a history) can't be ticked, and says why.
 */

/** What is drawn, and where its pictures come from. */
export type ShareData = ShareDrawData & (
  | { kind: "year"; projects: Project[]; lib: Library; patterns: PatternSummary[] | null }
  | { kind: "month"; projects: Project[]; lib: Library; patterns: PatternSummary[] | null }
  | { kind: "project"; picture: string | null; photo: boolean }
);

export function ShareDialog(props: ShareData & { onClose: () => void }) {
  return <ShareView help={props.kind === "project" ? "project#share-project" : "stats#stats-share"} onClose={props.onClose} {...useShare(props)} />;
}
