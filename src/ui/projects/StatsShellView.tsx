"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HelpLink } from "../common/HelpLink";
import { StatsPanel } from "./StatsPanel";
import s from "./stats.module.css";
import type { Figure } from "../common/Figures";
import { Button } from "../kit";

/** My stats' layout: the period and its numbers at the side, the title with *Поділитися* and the page beside them. */
export function StatsShellView({ title, period, figures, hold, more, share, onShare, dialog, children }: {
  title: string;
  period: ReactNode;
  figures: Figure[];
  /** The numbers aren't read yet: their places, empty. */
  hold?: boolean;
  /** Under the numbers (a month's finished projects). */
  more?: ReactNode;
  share: "share-year" | "share-month";
  /** None until there is something to share. */
  onShare?: () => void;
  dialog?: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations("projectsPage");
  return (
    <div className={s.cols}>
      <StatsPanel period={period} figures={figures} hold={hold} more={more} />
      <main className={s.main} data-testid="stats-page">
        <header className={s.head}>
          <h1>{title}<HelpLink to="stats#stats-what" /></h1>
          <Button icon="share" onClick={onShare} disabled={!onShare} testId={share}>{t("share")}</Button>
        </header>
        {children}
      </main>
      {dialog}
    </div>
  );
}
