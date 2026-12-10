"use client";

import dynamic from "next/dynamic";

const ProjectsApp = dynamic(() => import("./ProjectsApp"), { ssr: false });
const ProjectPage = dynamic(() => import("./ProjectPage"), { ssr: false });
const BuyPage = dynamic(() => import("./BuyPage"), { ssr: false });
const StatsPage = dynamic(() => import("./StatsPage"), { ssr: false });

/** Projects (`/projects`, SPEC §15.71): patterns being stitched, their materials, what to buy. */
export function ProjectsEntry() {
  return <ProjectsApp />;
}

/** One project (`/projects/<id>`). */
export function ProjectEntry({ id }: { id: string }) {
  return <ProjectPage id={id} />;
}

/** What to buy for every open project (`/projects/buy`, SPEC §15.72). */
export function BuyEntry() {
  return <BuyPage />;
}

/** My stats (`/projects/stats`, `/projects/stats/2025`, `/projects/stats/all`, SPEC §15.75). */
export function StatsEntry({ year }: { year: string | null }) {
  return <StatsPage year={year} />;
}
