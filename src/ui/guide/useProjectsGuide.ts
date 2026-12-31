"use client";

import { useEffect } from "react";
import { hrefOf, opens } from "@/core/nav/pages";
import { type SeenKey, seenMarks } from "@/editor/seenMarks";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useVisitor } from "../nav/useVisitor";
import { usePageMoments, whenFree } from "./pageMoments";
import { PROJECTS_TOUR } from "./pageTours";
import { useTour } from "./useTour";

const SEEN: SeenKey = "tipSeen.projects";
const close = () => usePageMoments.setState({ guide: false });

/**
 * The projects' guide on their list: by itself the first time (on this device or, signed in, on any), after What's new and
 * any open dialog; or asked for in ☰. `ready`: the list is there. Where storage is unavailable it stays quiet.
 */
export function useProjectsGuide(ready: boolean) {
  const { news, guide } = usePageMoments();
  useEffect(() => {
    if (!ready || news !== "done" || guide) return;
    let gone = false, stop = () => {};
    void seenMarks.has(SEEN).then((seen) => {
      if (!gone && !seen) stop = whenFree(() => void (seenMarks.mark(SEEN) && usePageMoments.setState({ guide: true })));
    });
    return () => {
      gone = true;
      stop();
    };
  }, [ready, news, guide]);
  return ready && guide;
}

export const useProjectsTour = () => useTour(PROJECTS_TOUR, close, { name: "projectsTitle", intro: true });

/** ☰ ▸ Projects guide: starts it over the list, going there first. Null for someone without projects. */
export function useOpenProjectsGuide(): (() => void) | null {
  const who = useVisitor(), path = usePathname(), router = useRouter();
  if (!who.signedIn || !opens("projects", who)) return null;
  const home = hrefOf("projects");
  return () => {
    seenMarks.mark(SEEN);
    usePageMoments.setState({ guide: true });
    if (path !== home) router.push(home);
  };
}
