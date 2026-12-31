"use client";

import { useTranslations } from "next-intl";
import { QuickFilters } from "../common/QuickFilters";
import { PanelPart } from "../common/SidePanel";
import { Tree } from "../kit";
import s from "./list.module.css";
import type { useProjectFilters } from "./useProjectFilters";

/**
 * The left panel of Projects by manufacturer or by readiness: the statuses, one at a time, and under them the tree of that
 * order, which scrolls by itself. `sheet`: in the filter button's sheet, one under the other.
 */
export function ProjectFiltersView({ statuses, nodes, treeLabel, sheet }: Pick<ReturnType<typeof useProjectFilters>, "statuses" | "nodes" | "treeLabel"> & { sheet?: boolean }) {
  const t = useTranslations("projectsPage");
  const quick = <QuickFilters title={t("status")} items={statuses} testId="status-filters" />;
  if (sheet) return <Tree label={treeLabel} nodes={nodes} filters={quick} testId="project-tree" />;
  return (
    <div className={s.filters}>
      <PanelPart ground className={s.statuses}>{quick}</PanelPart>
      <PanelPart className={s.tree}><Tree label={treeLabel} nodes={nodes} testId="project-tree" /></PanelPart>
    </div>
  );
}
