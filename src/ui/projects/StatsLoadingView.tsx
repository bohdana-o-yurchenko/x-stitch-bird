"use client";

import { useLocale, useTranslations } from "next-intl";
import { Async } from "../common/Async";
import { PeriodBar } from "./PeriodBar";
import { StatsShellView } from "./StatsShellView";
import { useMonthFigures, useMonthTitle, useYearFigures } from "./statsTexts";
import { Waiting } from "../kit";

/** My stats before its projects and days are in, or when they can't be read: the period and the title in their places. */
export function StatsLoadingView({ month, year, now, failed, onRetry }: { month: string | null; year: number | null; now: string; failed: boolean; onRetry: () => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const monthTitle = useMonthTitle(month ?? now.slice(0, 7), locale);
  const yearFigures = useYearFigures(null);
  const monthFigures = useMonthFigures(null);
  return (
    <StatsShellView title={month ? monthTitle : year === null ? t("statsAll") : t("statsYear", { year })}
      period={<PeriodBar month={month} year={year} now={now} years={[year ?? Number(now.slice(0, 4))]} />}
      figures={month ? monthFigures : yearFigures} hold share={month ? "share-month" : "share-year"}>
      <Async data={null} failed={failed} onRetry={onRetry} errorTitle={t("unreachableTitle")} errorHint={t("unreachableHint")} waiting={<Waiting height={620} />}>
        {() => null}
      </Async>
    </StatsShellView>
  );
}
