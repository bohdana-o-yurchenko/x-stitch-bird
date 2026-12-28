"use client";

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { FinishedCardView } from "./FinishedCardView";
import { NowRow } from "../common/ListRow";
import { projectHref } from "./projectHref";
import { useProjectPicture } from "./useProjectPicture";
import { useProgressOf } from "./useProgress";

/** A project in progress now. */
export function InProgressSection({ lib, p, pattern }: { lib: Library; p: Project; pattern: PatternSummary | undefined }) {
  const g = useProgressOf(p);
  const pic = useProjectPicture(lib, p, pattern);
  return <li><NowRow href={projectHref(p)} name={p.name} label={p.name} src={pic.src} photo={pic.photo} share={g.share} /></li>;
}

/** A finished project. */
export function FinishedCardSection({ lib, p, pattern }: { lib: Library; p: Project; pattern: PatternSummary | undefined }) {
  const pic = useProjectPicture(lib, p, pattern);
  return <FinishedCardView p={p} pic={pic} />;
}
