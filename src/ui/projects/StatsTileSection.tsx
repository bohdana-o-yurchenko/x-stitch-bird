"use client";

import type { ComponentProps } from "react";
import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Tile } from "../common/Tiles";
import { projectHref } from "./projectHref";
import { useProjectPicture } from "./useProjectPicture";

/** A project's tile under the graph of My stats, with its picture. */
export function StatsTileSection({ lib, p, pattern, ...tile }: { lib: Library; p: Project; pattern: PatternSummary | undefined } & Pick<ComponentProps<typeof Tile>, "sub" | "mark" | "square" | "stitched" | "pointed" | "onPoint" | "testId">) {
  const pic = useProjectPicture(lib, p, pattern);
  return <Tile href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={p.name} {...tile} />;
}
