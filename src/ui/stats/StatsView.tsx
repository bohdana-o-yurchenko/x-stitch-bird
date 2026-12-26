"use client";

import { useLocale, useTranslations } from "next-intl";
import { DAY_RANGES } from "@/core/time/days";
import { cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { Async } from "../common/Async";
import { frame } from "../common/pageFrame";
import type { StatsSortKey, StatsVM } from "./useStatsPage";
import s from "./stats.module.css";
import { formatNumber, numClass, Table, TableSkeleton, Tabs, type Column } from "../kit";
import { SearchField } from "../common/SearchField";
import { DateField } from "../common/DateField";

export function StatsView({ range, setRange, from, setFrom, to, setTo, whos, who, setWho, search, setSearch, sort, sortBy, loaded, failed, rows, sum, most, retry }: StatsVM) {
  const t = useTranslations("statsPage");
  const tc = useTranslations("common");
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, locale);
  const head = (key: StatsSortKey, label: string, num = true): Column => ({
    num,
    sort: sort.key === key ? (sort.desc ? "descending" : "ascending") : null,
    onSort: () => sortBy(key),
    label: <>{label}{sort.key === key && <span aria-hidden> {sort.desc ? "↓" : "↑"}</span>}</>,
  });
  return (
    <div className={frame.page}>
      <main className={s.main} data-testid="stats-page">
        <h1 className={s.title}>{t("title")}</h1>
        <p className={ui.hint}>{t("intro")}</p>

        <div className={s.controls}>
          <Tabs mode="pressed" label={t("range")} value={range} onChange={setRange}
            options={DAY_RANGES.map((r) => ({ value: r, label: t(`range_${r}`), testId: `stats-range-${r}` }))} />
          {range === "custom" && (
            <div className={s.dates}>
              <label>
                {t("from")}
                <DateField value={from} max={to || undefined} onChange={setFrom} testId="stats-from" />
              </label>
              <label>
                {t("to")}
                <DateField value={to} min={from || undefined} onChange={setTo} testId="stats-to" />
              </label>
            </div>
          )}
          <Tabs mode="pressed" label={t("who")} value={who} onChange={setWho}
            options={whos.map((w) => ({ value: w, label: t(`who_${w}`), testId: `stats-who-${w}` }))} />
          <SearchField label={tc("searchFor.features")} className={s.search} value={search} onChange={(v) => setSearch(v)} />
        </div>

        {!loaded || failed ? (
          <Async data={null} failed={failed} onRetry={retry} errorTitle={t("failed")} skeleton={<TableSkeleton rows={10} cols={4} rowHeight={40} />}>
            {() => null}
          </Async>
        ) : (
          <>
            <p className={s.summary} data-testid="stats-summary">
              <span><b>{n(sum.clicks + sum.keys)}</b> {t("total")}</span>
              <span><b>{n(sum.clicks)}</b> {t("clicks")}</span>
              <span><b>{n(sum.keys)}</b> {t("keys")}</span>
              <span><b>{n(rows.length)}</b> {t("features")}</span>
            </p>
            {rows.length === 0 ? (
              <p className={ui.hint}>{t("empty")}</p>
            ) : (
              <Table edge="inset" stickyHead hover testId="stats-table"
                columns={[head("feature", t("feature"), false), head("clicks", t("clicks")), head("keys", t("keys")), head("total", t("total")), { className: s.barCol, decorative: true }]}>
                    {rows.map((r) => {
                      const [command, arg] = r.feature.split(":");
                      return (
                        <tr key={r.feature}>
                          <td className={s.feature}>
                            {command}
                            {arg && <span className={s.arg}>: {arg}</span>}
                          </td>
                          <td className={numClass}>{n(r.clicks)}</td>
                          <td className={numClass}>{n(r.keys)}</td>
                          <td className={cx(numClass, s.total)}>{n(r.total)}</td>
                          <td className={s.barCol}>
                            <span className={s.bar} style={{ width: `${(r.total / most) * 100}%` }}>
                              <span className={s.barKeys} style={{ width: `${r.total ? (r.keys / r.total) * 100 : 0}%` }} />
                            </span>
                          </td>
                        </tr>
                      );
                    })}
              </Table>
            )}
          </>
        )}
      </main>
      <HomeFooter />
    </div>
  );
}
