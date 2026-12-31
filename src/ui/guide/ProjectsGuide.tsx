"use client";

import { createPortal } from "react-dom";
import { GuideTourView } from "./GuideTourView";
import { useProjectsGuide, useProjectsTour } from "./useProjectsGuide";

/** The projects' guide, over the whole page. `ready`: the list is there (empty too). */
export function ProjectsGuide({ ready }: { ready: boolean }) {
  return useProjectsGuide(ready) ? createPortal(<Tour />, document.body) : null;
}

function Tour() {
  return <GuideTourView {...useProjectsTour()} />;
}
