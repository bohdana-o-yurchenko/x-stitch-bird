"use client";

import dynamic from "next/dynamic";

const ProjectsApp = dynamic(() => import("./ProjectsApp"), { ssr: false });

/** Projects (`/projects`, SPEC §15.71): patterns being stitched, their materials, what to buy. */
export function ProjectsEntry() {
  return <ProjectsApp />;
}
