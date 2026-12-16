"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import { focused, setFocus } from "@/editor/queue";
import { useChange } from "./changes";

/**
 * ★ in focus (SPEC §15.77): only a project being stitched, at most three — a fourth asks which one leaves. The ones in
 * focus are the big cards on top of the Projects page.
 */
export function useFocus(p: Project, canEdit: boolean, onNotice?: (text: string) => void) {
  const t = useTranslations("projectsPage");
  const [full, setFull] = useState(false);
  const run = useChange();
  return {
    shown: !(p.status !== "active" || (!canEdit && !p.starred)),
    on: !!p.starred,
    toggle: async () => {
      const r = await setFocus(p.id, !p.starred);
      if (r === "full") setFull(true);
      else if (!r) onNotice?.(t("notSaved"));
    },
    full,
    closeFull: () => setFull(false),
    /** The projects in focus now (while the dialog asks which one leaves). */
    inFocus: (): Project[] => focused(),
    /** `other` leaves the focus, this one takes its place. */
    replace: (other: Project) => {
      setFull(false);
      void run(() => setFocus(p.id, true, other.id).then((r) => (r === "full" ? null : r)), () => t("focusReplaced", { name: p.name, other: other.name }));
    },
  };
}
