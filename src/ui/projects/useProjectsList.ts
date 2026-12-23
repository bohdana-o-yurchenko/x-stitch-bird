"use client";

import { useEffect, useState } from "react";
import { projectOrder } from "@/core/projects/plan";
import { inFocus, MAX_FOCUS, type Needs, type Project, type Status } from "@/core/projects/projects";
import { projectsStore } from "@/editor/projects";
import { showToast } from "../common/PageToast";
import { replaceProgress } from "@/editor/progress";
import type { PatternSummary } from "@/editor/types";
import { useRouter } from "@/i18n/navigation";
import { useChoice } from "../hooks/useChoice";
import { useProgress } from "./useProgress";
import { useProjectsPage } from "./useProjectsPage";
import { useKeptScroll } from "./keptScroll";

/**
 * The Projects page without its layout (mobile plan 2.3): what both the laptop's and the phone's Projects show — the
 * list, its search, grouping and view, the ones in focus, the plan, and making a new project. The page lays it out.
 */
export function useProjectsList() {
  const router = useRouter();
  const page = useProjectsPage();
  const { lib, allowed, projects, stash, plan, patterns, canEdit } = page;
  const { byProject } = useProgress();
  const [view, setView] = useChoice("projectsView", ["list", "gallery"] as const, "list");
  const [by, setBy] = useChoice("projectsBy", ["status", "readiness", "maker"] as const, "status");
  const [adding, setAdding] = useState<{ pattern?: PatternSummary; status?: Status } | null>(null);
  const [query, setQuery] = useState("");
  // started from a pattern (My patterns, the editor): /projects?new=<pattern id>; a finished one (My stats): ?new=done
  useEffect(() => {
    if (!patterns || !canEdit) return;
    const id = new URLSearchParams(window.location.search).get("new");
    if (!id) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAdding(id === "done" ? { status: "done" } : { pattern: patterns.find((p) => p.id === id) });
    window.history.replaceState(null, "", window.location.pathname);
  }, [patterns, canEdit]);

  // what's on top (in focus, what each lacks) comes from the list and the plan: until both are known, the page is one
  // skeleton — then all of it at once, nothing pushed down after (B65)
  const ready = !!projects.failed || (!!projects.items && (!!plan || !!stash.failed));
  // back from a project: where the list was scrolled (B40)
  useKeptScroll(allowed && ready, !!plan || !!projects.failed);

  const list = projects.items ? [...projects.items.values()].sort(projectOrder) : null;
  // search (as My designs): its name, manufacturer, pattern's name
  const q = query.trim().toLocaleLowerCase();
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);
  const shown = list && (!q ? list : list.filter((p) => [p.name, p.maker, patternOf(p)?.name].some((v) => v?.toLocaleLowerCase().includes(q))));
  const plans = new Map(plan?.projects.map((p) => [p.project.id, p]) ?? []);
  const stashList = [...(stash.items?.values() ?? [])];
  // in focus: the starred ones, pinned; the places left go to others being stitched, last logged first
  const lastDay = (p: Project) => (byProject?.get(p.id) ?? []).reduce((a, e) => (e.day > a ? e.day : a), "");
  const starred = (list ?? []).filter(inFocus);
  const others = (list ?? []).filter((p) => p.status === "active" && !inFocus(p)).sort((a, b) => lastDay(b).localeCompare(lastDay(a)));
  const focus = [...starred, ...others].slice(0, MAX_FOCUS);

  /** A new project made (and its progress file's days, SPEC §15.81), then opened. False when it couldn't be saved. */
  const create = async (p: Project, needs: Needs | null, days?: { day: string; stitches: number }[]) => {
    const made = { ...p, needs: needs ?? (p.patternId ? await lib.needsOf(p.patternId, p.fabric) : null) };
    const at = p.patternId ? patterns?.find((x) => x.id === p.patternId)?.updatedAt : undefined;
    if (!(await projectsStore.put({ ...made, ...(at && made.needs ? { needsAt: at } : {}) }))) return false;
    if (days?.length) await replaceProgress(made.id, days);
    router.push(`/projects/${made.id.slice("project:".length)}`);
    return true;
  };

  // a word after an action: a toast, over the page (nothing pushed down)
  const setNotice = (text: string) => showToast(text);

  return { ...page, reloadProjects: projectsStore.reload, setNotice, view, setView, by, setBy, adding, setAdding, query, setQuery, q, ready, list, shown, plans, patternOf, stashList, focus, create };
}
