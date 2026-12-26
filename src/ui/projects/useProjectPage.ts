"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { materialsShown } from "@/core/projects/materials";
import { lacksOf, type ProjectPlan } from "@/core/projects/plan";
import { isOpen, isStarted, type Project, type Status } from "@/core/projects/projects";
import { projectsStore } from "@/editor/projects";
import { changeStatus } from "@/editor/queue";
import { showError, showToast } from "../common/PageToast";
import { usePastedImage } from "../hooks/usePastedImage";
import { useChoice } from "../hooks/useChoice";
import { useChange } from "./changes";
import { useFinish } from "./useFinish";
import { useReturnToList } from "./keptScroll";
import { keepProjectPhoto, pickProjectPhoto } from "./projectPhoto";
import { useProjectPicture } from "./useProjectPicture";
import { useProjectsPage } from "./useProjectsPage";

/** Started: stitching, paused or finished — its progress comes first. */

/**
 * One project's page without its layout (mobile plan 2.3): the project, its plan, what is left to get, its status and
 * what is done with it (a status change, finishing, the photo), and the tab / fold choices. The laptop's and the
 * phone's project screens both lay this out.
 */
export function useProjectPage(id: string) {
  const t = useTranslations("projectsPage");
  const tc = useTranslations("common");
  const page = useProjectsPage();
  const { lib, projects, stash, plan, patterns, canEdit } = page;
  const [materialsOpen, setShowMaterials] = useChoice("projectMaterials", ["auto", "closed", "open"] as const, "auto");
  /** Just finished: the congratulations, with the plan as it was (what came from the kit). */
  const [celebrating, setCelebrating] = useState<{ plan?: ProjectPlan } | null>(null);
  const run = useChange();
  const finish = useFinish();
  // a word after an action: a toast, over the page (nothing pushed down)
  const setNotice = (text: string) => showToast(text);
  const p = projects.items?.get(`project:${id}`) ?? null;
  const pattern = p?.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined;
  const pic = useProjectPicture(lib, p ?? ({} as Project), pattern);
  useReturnToList();
  // a kit's photo pasted (B54): where it has one (no pattern, no file), as Add / Change the photo — with Undo
  usePastedImage(async (file) => {
    if (!p) return;
    const before = p.image;
    const image = await keepProjectPhoto(file, setNotice, t);
    if (!image) return;
    if (!(await projectsStore.update(p.id, { image }))) return showError(tc("notSaved"));
    showToast(t(before ? "photoChanged" : "photoAdded"), () => projectsStore.update(p.id, { image: before }));
  }, { on: !!p && canEdit && !p.patternId && !p.file });

  const pp = p ? plan?.projects.find((x) => x.project.id === p.id) : undefined;
  const stashList = [...(stash.items?.values() ?? [])];
  const open = !!p && isOpen(p.status);
  const started = !!p && isStarted(p.status);
  /** Finished: at once, then the congratulations; any other status is a change with Undo. */
  const setStatus = (st: Status) => void (st === "done"
    ? finish(p!, pp, stashList).then((ok) => ok && setCelebrating({ plan: pp }))
    : run(() => changeStatus(p!.id, st), undefined, { smooth: true }));
  /** A kit's photo picked and kept (the person says why not). */
  const photo = async () => {
    const image = await pickProjectPhoto(setNotice, t);
    if (image) await projectsStore.update(p!.id, { image });
  };
  const buyCount = pp ? lacksOf(pp) : 0;
  const edit = canEdit && open;
  // something still to get: missing, or on its way
  const toGet = !!pp && open && (lacksOf(pp) > 0 || [...pp.threads, ...pp.beads].some((l) => l.coming > 0) || !!pp.fabric?.piece?.ordered || pp.extras.some((e) => e.state === "ordered"));
  // decided once, as the project's plan arrives: getting the last thing mustn't fold the table under the hand
  const [first, setFirst] = useState<{ id: string; toGet: boolean } | null>(null);
  if (pp && first?.id !== pp.project.id) setFirst({ id: pp.project.id, toGet });
  const showMaterials = materialsShown(materialsOpen, first ? first.toGet : toGet);
  // everything gathered: kitting is over
  const arrived = !!p && p.status === "kitting" && edit && !!pp && !!p.needs && !toGet;

  return {
    ...page, reloadProjects: projectsStore.reload, p, pp, pattern, pic, stashList, open, started, edit, showMaterials, setShowMaterials,
    celebrating, setCelebrating, setStatus, photo, setNotice, buyCount, toGet, arrived,
  };
}
