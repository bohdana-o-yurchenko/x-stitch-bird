"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { STAND_IN_ID } from "../install/serviceWorker";

const ProjectsApp = dynamic(() => import("./ProjectsApp"), { ssr: false });
const ProjectPage = dynamic(() => import("./ProjectPage"), { ssr: false });
const BuyPage = dynamic(() => import("./BuyPage"), { ssr: false });
const StatsPage = dynamic(() => import("./StatsPage"), { ssr: false });

/** Projects (`/projects`, SPEC §15.71): patterns being stitched, their materials, what to buy. */
export function ProjectsEntry() {
  return <ProjectsApp />;
}

const noChange = () => () => {};
const idInAddress = () => decodeURIComponent(window.location.pathname.replace(/\/+$/, "").split("/").pop() ?? "");

/**
 * One project (`/projects/<id>`). Opened without the internet, the installed app serves the page saved at the
 * stand-in id for every project (B68 §14): the real one is the address's.
 */
export function ProjectEntry({ id }: { id: string }) {
  const shown = useSyncExternalStore(noChange, () => (id === STAND_IN_ID ? idInAddress() : id), () => id);
  return <ProjectPage id={shown} />;
}

/** What to buy for every open project (`/projects/buy`, SPEC §15.72). */
export function BuyEntry() {
  return <BuyPage />;
}

/** My stats (`/projects/stats`, `/projects/stats/2025`, `/projects/stats/all`, SPEC §15.75). */
export function StatsEntry({ year }: { year: string | null }) {
  return <StatsPage year={year} />;
}
