"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Figures, type Figure } from "../common/Figures";
import { PanelPart, SidePanel } from "../common/SidePanel";
import s from "./stats.module.css";

/** My stats' side panel: the period, its numbers, a month's finished projects. On top of the page in a narrow window. */
export function StatsPanel({ period, figures, hold, more }: { period: ReactNode; figures: Figure[]; hold?: boolean; more?: ReactNode }) {
  const t = useTranslations("projectsPage");
  return (
    <SidePanel label={t("statsTitle")} size="slim" stack testId="stats-panel">
      <PanelPart>{period}</PanelPart>
      <PanelPart ground><Figures look="list" rows={figures} className={hold ? s.hold : undefined} /></PanelPart>
      {more && <PanelPart>{more}</PanelPart>}
    </SidePanel>
  );
}
