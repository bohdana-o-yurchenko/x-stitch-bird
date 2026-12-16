"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatNumber } from "../kit";
import type { DaysLeftAt } from "./useDaysLeft";

/** *≈ N days*, why on hover; its place is kept while the days load (`at` null). */
export function DaysLeftView({ at, className }: { at: DaysLeftAt | null; className?: string }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  return (
    <span className={className} title={at ? t("forecastGuess", { days: at.days, n: formatNumber(at.perDay, locale), why: at.why }) : undefined} data-testid="days-left">
      {at ? t("daysLeftShort", { days: at.days }) : " "}
    </span>
  );
}
