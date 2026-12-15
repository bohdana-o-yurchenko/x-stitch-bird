"use client";

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { FinishedCardView } from "./FinishedCardView";
import { InProgressView } from "./InProgressView";
import { useProjectPicture } from "./useProjectPicture";
import { useProgressOf } from "./useProgress";

/** A project in progress now. */
export function InProgressSection({ p }: { p: Project }) {
  const g = useProgressOf(p);
  return <InProgressView p={p} share={g.share} />;
}

/** A finished project. */
export function FinishedCardSection({ lib, p, pattern }: { lib: Library; p: Project; pattern: PatternSummary | undefined }) {
  const pic = useProjectPicture(lib, p, pattern);
  return <FinishedCardView p={p} pic={pic} />;
}
