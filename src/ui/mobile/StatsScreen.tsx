"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Bars } from "../charts/Charts";
import { Card, CardSkeleton, Select, Skeleton, TileGridSkeleton } from "../kit";
import { useStatsPage } from "../projects/useStatsPage";
import s from "./mobile.module.css";

/**
 * My stats on a phone or tablet (mobile plan 3.2): a year of stitching, or all of it, one chart per row at full width — the
 * numbers, then the crosses a month by project; a tap on a bar shows its hint. The same figures as the laptop's page
 * (`useStatsPage`); a month's address shows its year.
 */
export function StatsScreen({ year: param }: { year: string | null }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const router = useRouter();
  const st = useStatsPage(param);
  if (!st.allowed) return null;
  if (!st.ready)
    return (
      <section className={s.screen} aria-busy="true" data-testid="stats-loading">
        <Skeleton shape="line" width="40%" height={32} />
        <CardSkeleton height={120} />
        <CardSkeleton height={260} />
        <TileGridSkeleton count={4} />
      </section>
    );
  const { y, years, used, year } = st;
  const n = (v: number) => v.toLocaleString(locale);
  const monthLabel = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString(locale, { month: "short", ...(year === null ? { year: "2-digit" } : {}) });
  const figures: [string, number | null][] = [[t("figCrosses"), y.crosses], [t("figFinished"), y.finished.length], [t("figDays"), y.daysStitched], [t("figStreak"), y.longestStreak], [t("figPerDay"), y.perDay], [t("figPerHour"), y.perHour]];
  return (
    <section className={s.screen} data-testid="stats-page">
      <Select size="lg" label={t("statsYears")} value={year === null ? "all" : String(year)} onChange={(v: string) => router.push(`/projects/stats/${v}`)} testId="stats-year"
        options={[...years.slice(0, 8).map((x) => ({ value: String(x), label: String(x) })), { value: "all", label: t("allTime") }]} />
      <div className={s.figureGrid}>
        {figures.filter(([, v]) => v !== null).map(([label, v]) => <div key={label} className={s.figure}><b>{n(v!)}</b><span>{label}</span></div>)}
      </div>
      {y.months.length > 0 && (
        <Card title={t("crossesAMonth")}>
          <Bars label={t("crossesAMonth")} series={used.map((p) => ({ key: p.id, name: p.name }))}
            bars={y.months.map((m) => ({
              key: m.month, label: monthLabel(m.month),
              parts: used.map((p) => ({ series: p.id, value: m.byProject.get(p.id) ?? 0 })),
              tip: <>{monthLabel(m.month)}: <b>{n([...m.byProject.values()].reduce((a, b) => a + b, 0))}</b>{used.filter((p) => m.byProject.get(p.id)).map((p) => <div key={p.id}>{p.name}: {n(m.byProject.get(p.id)!)}</div>)}</>,
            }))} />
        </Card>
      )}
    </section>
  );
}
