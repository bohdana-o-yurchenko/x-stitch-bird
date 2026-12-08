"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usageTotals, type UsageTotal } from "@/editor/library";
import { cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { useIsAdmin } from "../account/useIsAdmin";
import { Async } from "../common/Async";
import home from "../home/home.module.css";
import s from "./stats.module.css";
import { ButtonGroup, controlClass, GroupItem, numClass, SearchField, Table, TableSkeleton, type Column } from "../kit";

const RANGES = ["all", "7", "30", "90", "custom"] as const;
type Range = (typeof RANGES)[number];
const WHO = ["all", "in", "out"] as const;
type Who = (typeof WHO)[number];
type SortKey = "feature" | "clicks" | "keys" | "total";

/** A UTC day, `back` days before today. */
const day = (back = 0) => new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10);

/** The days a range asks for: null = open. */
function bounds(range: Range, from: string, to: string): [string | null, string | null] {
  if (range === "all") return [null, null];
  if (range === "custom") return [from || null, to || null];
  return [day(Number(range) - 1), null];
}

interface Row {
  feature: string;
  clicks: number;
  keys: number;
  total: number;
}

const rowFor = (t: UsageTotal, who: Who): Row => {
  const clicks = who === "in" ? t.clicksIn : who === "out" ? t.clicksOut : t.clicksIn + t.clicksOut;
  const keys = who === "in" ? t.keysIn : who === "out" ? t.keysOut : t.keysIn + t.keysOut;
  return { feature: t.feature, clicks, keys, total: clicks + keys };
};

/**
 * Feature usage (SPEC §15.55), for admins: how often each button and shortcut was used, summed over everyone —
 * all time or a range of days, everyone or signed in / signed out only. For anyone else there is no such page.
 */
export default function StatsApp() {
  const t = useTranslations("statsPage");
  const tc = useTranslations("common");
  const locale = useLocale();
  const { allowed } = useSignedInOnly();
  const admin = useIsAdmin();
  const [range, setRange] = useState<Range>("all");
  const [from, setFrom] = useState(day(29));
  const [to, setTo] = useState(day());
  const [who, setWho] = useState<Who>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "total", desc: true });
  // the answer for one range of days: while another range is asked for, the page says it's loading
  const [answer, setAnswer] = useState<{ query: string; totals: UsageTotal[] | null } | null>(null);

  const [qFrom, qTo] = bounds(range, from, to);
  const query = `${qFrom}…${qTo}`;
  /** Try again: asks once more. */
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!allowed || !admin) return;
    let live = true;
    void usageTotals(qFrom, qTo).then((totals) => live && setAnswer({ query: `${qFrom}…${qTo}`, totals }));
    return () => {
      live = false;
    };
  }, [allowed, admin, qFrom, qTo, tries]);
  const loaded = answer?.query === query ? answer : null;
  const failed = !!loaded && !loaded.totals;
  const totals = loaded?.totals;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (totals ?? []).map((x) => rowFor(x, who)).filter((r) => r.total > 0 && (!q || r.feature.toLowerCase().includes(q)));
    const dir = sort.desc ? -1 : 1;
    return list.sort((a, b) => (sort.key === "feature" ? a.feature.localeCompare(b.feature) : a[sort.key] - b[sort.key] || a.feature.localeCompare(b.feature)) * dir);
  }, [totals, who, search, sort]);
  const sum = rows.reduce((acc, r) => ({ clicks: acc.clicks + r.clicks, keys: acc.keys + r.keys }), { clicks: 0, keys: 0 });
  const most = Math.max(1, ...rows.map((r) => r.total));
  const n = (v: number) => v.toLocaleString(locale);

  if (!allowed || !admin) return null;
  const head = (key: SortKey, label: string, num = true): Column => ({
    num,
    sort: sort.key === key ? (sort.desc ? "descending" : "ascending") : null,
    onSort: () => setSort((o) => ({ key, desc: o.key === key ? !o.desc : key !== "feature" })),
    label: <>{label}{sort.key === key && <span aria-hidden> {sort.desc ? "↓" : "↑"}</span>}</>,
  });
  return (
    <div className={home.page}>
      <main className={s.main} data-testid="stats-page">
        <h1 className={s.title}>{t("title")}</h1>
        <p className={ui.hint}>{t("intro")}</p>

        <div className={s.controls}>
          <ButtonGroup mode="pressed" label={t("range")}>
            {RANGES.map((r) => (
              <GroupItem key={r} on={range === r} onClick={() => setRange(r)} testId={`stats-range-${r}`}>
                {t(`range_${r}`)}
              </GroupItem>
            ))}
          </ButtonGroup>
          {range === "custom" && (
            <div className={s.dates}>
              <label>
                {t("from")}
                <input className={controlClass()} type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
              </label>
              <label>
                {t("to")}
                <input className={controlClass()} type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
              </label>
            </div>
          )}
          <ButtonGroup mode="pressed" label={t("who")}>
            {WHO.map((w) => (
              <GroupItem key={w} on={who === w} onClick={() => setWho(w)} testId={`stats-who-${w}`}>
                {t(`who_${w}`)}
              </GroupItem>
            ))}
          </ButtonGroup>
          <SearchField label={tc("searchFor.features")} className={s.search} value={search} onChange={(v) => setSearch(v)} />
        </div>

        {!loaded || failed ? (
          <Async data={null} failed={failed} onRetry={() => { setAnswer(null); setTries((n) => n + 1); }} errorTitle={t("failed")} skeleton={<TableSkeleton rows={10} cols={4} rowHeight={40} />}>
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
