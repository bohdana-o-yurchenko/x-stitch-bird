"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { addLeftovers, kitLeftovers, type KitLeftover } from "@/core/projects/leftovers";
import type { ProjectPlan } from "@/core/projects/plan";
import { snapshot } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { useChange } from "./changes";

export type LeftoversVM = ReturnType<typeof useLeftovers>;

export function useLeftovers(plan: ProjectPlan) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const [rows, setRows] = useState<KitLeftover[]>(() => kitLeftovers(plan));
  const change = (next: KitLeftover) => setRows((list) => list.map((r) => (r.ref === next.ref && r.kind === next.kind ? next : r)));
  const some = rows.filter((r) => r.left > 0).length;

  const save = async () => {
    // the stash as it is now: finishing has already taken what the project set aside
    const put = addLeftovers(rows, [...(stashStore.get().items?.values() ?? [])]);
    if (!put.length) return;
    const ok = await run(async () => {
      const undo = snapshot({ stash: put.map((i) => i.id) });
      return (await stashStore.change(put, [])) ? undo : null;
    }, () => t("leftoversToast", { n: some }), { stays: true });
    if (!ok) return false;
  };

  return { rows, change, some, save };
}
