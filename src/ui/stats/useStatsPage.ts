"use client";

import { useEffect, useMemo, useState } from "react";
import { dayBounds, utcDay, type DayRange } from "@/core/time/days";
import { usageTotals, type UsageTotal } from "@/editor/library";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { useIsAdmin } from "../account/useIsAdmin";

const WHO = ["all", "in", "out"] as const;
type Who = (typeof WHO)[number];
export type StatsSortKey = "feature" | "clicks" | "keys" | "total";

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

/** The usage page: the days and who asked for, what came, and how it is searched and sorted. */
export function useStatsPage() {
  const { allowed } = useSignedInOnly();
  const admin = useIsAdmin();
  const [range, setRange] = useState<DayRange>("all");
  const [from, setFrom] = useState(() => utcDay(Date.now(), 29));
  const [to, setTo] = useState(() => utcDay(Date.now()));
  const [who, setWho] = useState<Who>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: StatsSortKey; desc: boolean }>({ key: "total", desc: true });
  // the answer for one range of days: while another range is asked for, the page says it's loading
  const [answer, setAnswer] = useState<{ query: string; totals: UsageTotal[] | null } | null>(null);

  const [qFrom, qTo] = dayBounds(range, from, to);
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

  const sortBy = (key: StatsSortKey) => setSort((o) => ({ key, desc: o.key === key ? !o.desc : key !== "feature" }));
  const retry = () => {
    setAnswer(null);
    setTries((n) => n + 1);
  };

  return { shown: allowed && admin, range, setRange, from, setFrom, to, setTo, whos: WHO, who, setWho, search, setSearch, sort, sortBy, loaded, failed, rows, sum, most, retry };
}

export type StatsVM = ReturnType<typeof useStatsPage>;
