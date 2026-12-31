"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Figures, type Figure } from "../common/Figures";
import { PanelPart, SidePanel } from "../common/SidePanel";
import { cx } from "../kit";
import s from "./stats.module.css";

/** My stats' side panel: the period and its numbers. On top of the page in a narrow window. */
export function StatsPanel({ period, figures, hold }: { period: ReactNode; figures: Figure[]; hold?: boolean }) {
  const t = useTranslations("projectsPage");
  return (
    <SidePanel label={t("statsTitle")} size="slim" stack testId="stats-panel">
      <PanelPart>{period}</PanelPart>
      <PanelPart ground><Figures look="list" rows={figures} className={cx(s.figures, hold && s.hold)} /></PanelPart>
    </SidePanel>
  );
}
