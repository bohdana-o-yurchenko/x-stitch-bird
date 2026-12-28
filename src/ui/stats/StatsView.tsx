"use client";

import { useLocale, useTranslations } from "next-intl";
import { DAY_RANGES } from "@/core/time/days";
import { cx } from "../common/widgets";
import { Async } from "../common/Async";
import { frame } from "../common/pageFrame";
import type { StatsSortKey, StatsVM } from "./useStatsPage";
import s from "./stats.module.css";
import { Chip, type Column, formatNumber, numClass, Placeholder, Table, Waiting } from "../kit";
import { Figures } from "../common/Figures";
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
        <p className={s.intro}>{t("intro")}</p>

        <div className={s.controls}>
          <div className={s.chips} role="group" aria-label={t("range")}>
            {DAY_RANGES.map((r) => <Chip key={r} pressed={range === r} onClick={() => setRange(r)} testId={`stats-range-${r}`}>{t(`range_${r}`)}</Chip>)}
          </div>
          <div className={s.chips} role="group" aria-label={t("who")}>
            {whos.map((w) => <Chip key={w} pressed={who === w} onClick={() => setWho(w)} testId={`stats-who-${w}`}>{t(`who_${w}`)}</Chip>)}
          </div>
          <SearchField label={tc("searchFor.features")} className={s.search} value={search} onChange={(v) => setSearch(v)} />
        </div>
        {range === "custom" && (
          <div className={s.dates}>
            <label>
              {t("from")}
              <DateField size="sm" className={s.date} value={from} max={to || undefined} onChange={setFrom} testId="stats-from" />
            </label>
            <label>
              {t("to")}
              <DateField size="sm" className={s.date} value={to} min={from || undefined} onChange={setTo} testId="stats-to" />
            </label>
          </div>
        )}

        {!loaded || failed ? (
          <Async data={null} size="md" failed={failed} onRetry={retry} errorTitle={t("failed")} waiting={<Waiting height={400} />}>
            {() => null}
          </Async>
        ) : (
          <>
            <Figures className={s.figures} testId="stats-summary" rows={[
              { value: n(sum.clicks + sum.keys), label: t("total") },
              { value: n(sum.clicks), label: t("clicks") },
              { value: n(sum.keys), label: t("keys") },
              { value: n(rows.length), label: t("features") },
            ]} />
            {rows.length === 0 ? (
              <Placeholder size="sm" icon="stats" title={t("empty")} />
            ) : (
              <Table className={s.table} stickyHead hover testId="stats-table"
                columns={[head("feature", t("feature"), false), head("clicks", t("clicks")), head("keys", t("keys")), head("total", t("total")), { className: s.barCol, decorative: true, label: <span className={s.legend}><span><i />{t("clicks")}</span><span><i className={s.keys} />{t("keys")}</span></span> }]}>
                    {rows.map((r) => {
                      const [command, arg] = r.feature.split(":");
                      return (
                        <tr key={r.feature}>
                          <td className={s.feature}>
                            <b>{command}</b>
                            {arg && <span className={s.arg}> {arg}</span>}
                          </td>
                          <td className={numClass}>{n(r.clicks)}</td>
                          <td className={numClass}>{n(r.keys)}</td>
                          <td className={cx(numClass, s.total)}>{n(r.total)}</td>
                          <td className={s.barCol}>
                            <span className={s.bar} style={{ width: `${(r.total / most) * 100}%` }}>
                              {r.clicks > 0 && <i style={{ flexGrow: r.clicks }} />}
                              {r.keys > 0 && <i className={s.keys} style={{ flexGrow: r.keys }} />}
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
    </div>
  );
}
