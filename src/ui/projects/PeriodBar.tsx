"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { monthName } from "./monthWords";
import s from "./stats.module.css";
import { cx, Icon, IconButton, iconButtonClass, Select, tabsClass } from "../kit";

type Href = React.ComponentProps<typeof Link>["href"];

/** ‹ or ›: a link to the period beside this one, or the same button with nowhere to go. */
function Arrow({ href, icon, label, testId }: { href: Href | null; icon: "back" | "right"; label: string; testId?: string }) {
  return href ? <Link href={href} className={iconButtonClass({ variant: "quiet" })} aria-label={label} title={label} data-testid={testId}><Icon name={icon} /></Link>
    : <IconButton icon={icon} testId={testId} label={label} variant="quiet" disabled />;
}

const capital = (x: string, locale: string) => x.charAt(0).toLocaleUpperCase(locale) + x.slice(1);

/**
 * Month | Year | All time, and under them ‹ the year, or the month's name ›; all time has nothing to say there, but the line keeps
 * its place, so nothing under it moves. `years` newest first; `prev` / `next` the months around this one.
 */
export function PeriodBar({ month, year, now, years, prev = null, next = null }: { month: string | null; year: number | null; now: string; years: number[]; prev?: string | null; next?: string | null }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const router = useRouter();
  const thisYear = Number(now.slice(0, 4));
  // the month view opens on this month in this year, else on the year's last month
  const monthHref = `/projects/stats/${year === null || year === thisYear ? now.slice(0, 7) : `${year}-12`}`;
  const at = year === null ? -1 : years.indexOf(year);
  const older = at >= 0 ? years[at + 1] : years.find((x) => year !== null && x < year);
  const newer = at > 0 ? years[at - 1] : undefined;
  const options = year === null || at >= 0 ? years : [...years, year].sort((a, b) => b - a);
  return (
    <div className={s.period}>
      <nav className={cx(tabsClass(), s.tabs)} aria-label={t("statsView")} data-testid="stats-view">
        <Link href={month ? `/projects/stats/${month}` : monthHref} aria-current={month ? "page" : undefined} data-testid="stats-view-month">{t("statsViewMonth")}</Link>
        <Link href={`/projects/stats/${year ?? thisYear}`} aria-current={!month && year !== null ? "page" : undefined} data-testid="stats-view-year">{t("statsViewYear")}</Link>
        <Link href="/projects/stats/all" aria-current={year === null ? "page" : undefined} data-testid="stats-view-all">{t("allTime")}</Link>
      </nav>
      {month ? (
        <nav className={s.step} aria-label={t("statsMonths")}>
          <Arrow href={prev && `/projects/stats/${prev}`} icon="back" label={t("prevMonth")} testId="stats-prev-month" />
          <b>{capital(monthName(month, locale), locale)} {month.slice(0, 4)}</b>
          <Arrow href={next && `/projects/stats/${next}`} icon="right" label={t("nextMonth")} testId="stats-next-month" />
        </nav>
      ) : year === null ? <div className={s.step} aria-hidden="true" /> : (
        <nav className={s.step} aria-label={t("statsYears")}>
          <Arrow href={older ? `/projects/stats/${older}` : null} icon="back" label={t("prevYear")} />
          <Select label={t("statsYears")} testId="stats-year" value={year} options={options.map((x) => ({ value: x, label: String(x) }))} onChange={(x) => router.push(`/projects/stats/${x}`)} />
          <Arrow href={newer ? `/projects/stats/${newer}` : null} icon="right" label={t("nextYear")} />
        </nav>
      )}
    </div>
  );
}
