"use client";

import { useEffect, useLayoutEffect } from "react";
import { ownFabrics } from "@/editor/fabrics";
import { sharedLibrary } from "@/editor/library";
import { progressStore } from "@/editor/progress";
import { projectsStore } from "@/editor/projects";
import { wantsStore } from "@/editor/wants";
import { stashStore } from "@/editor/stash";
import { usePathname } from "@/i18n/navigation";
import { useRole } from "../account/useRole";
import { useSignedInOnly } from "../account/useSignedInOnly";

/**
 * The account's lists the main pages show — own floss and beads, own fabrics, the stash, projects and their
 * progress, and (while idle) which patterns use each colour — read as soon as the account is known, by the pages' frame (it stays while going from page to page). A
 * page then opens with them already there, instead of drawing first and filling in. Each is read once per account
 * (the stores and the tab's cache keep them); the pages still ask again quietly.
 *
 * It also tells the library who is signed in, for every page: the session's person, or until it answers the one here
 * last time. In a layout effect: those run before any page's effects, so a page never reads before it is said.
 */
export function useWarmAccount(user: string | null) {
  // stitching's (SPEC §15.79): the stash, projects and their progress
  const stitch = useRole("stitch");
  const { isPending, allowed } = useSignedInOnly();
  // said again on each page: an answer "not signed in" (401) puts it out in between
  const path = usePathname();
  useLayoutEffect(() => {
    if (!isPending) sharedLibrary().setSignedIn(allowed);
  }, [isPending, allowed, path]);
  useEffect(() => {
    if (!user) return;
    const lib = sharedLibrary();
    void lib.threads();
    void ownFabrics.list();
    // which patterns use each colour (the colour panel's last section): every pattern read — so only while idle
    const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const id = w.requestIdleCallback ? w.requestIdleCallback(() => void lib.colourUses(), { timeout: 4000 }) : window.setTimeout(() => void lib.colourUses(), 2000);
    return () => (w.cancelIdleCallback ? w.cancelIdleCallback(id) : window.clearTimeout(id));
  }, [user]);
  useEffect(() => {
    stashStore.load(user && stitch !== "none" ? user : null);
    wantsStore.load(user && stitch !== "none" ? user : null);
  }, [user, stitch]);
  useEffect(() => {
    const who = user && stitch !== "none" ? user : null;
    projectsStore.load(who);
    progressStore.load(who);
  }, [user, stitch]);
}
