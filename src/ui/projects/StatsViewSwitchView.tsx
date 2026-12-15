"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { groupClass } from "../kit";

/** Year | Month: the month view opens on this month in this year, else on the year's last month. */
export function StatsViewSwitchView({ month, year, now }: { month: string | null; year: number | null; now: string }) {
  const t = useTranslations("projectsPage");
  const thisYear = Number(now.slice(0, 4));
  const monthHref = `/projects/stats/${year === null || year === thisYear ? now.slice(0, 7) : `${year}-12`}`;
  return (
    <nav className={groupClass()} aria-label={t("statsView")} data-testid="stats-view">
      <Link href={`/projects/stats/${month ? month.slice(0, 4) : year ?? "all"}`} aria-current={!month ? "page" : undefined} data-testid="stats-view-year">{t("statsViewYear")}</Link>
      <Link href={monthHref} aria-current={month ? "page" : undefined} data-testid="stats-view-month">{t("statsViewMonth")}</Link>
    </nav>
  );
}
