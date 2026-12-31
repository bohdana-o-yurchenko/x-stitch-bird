"use client";

import { useTranslations } from "next-intl";
import type { Readiness } from "@/core/projects/readiness";
import { Meter, Tabs, useDevice } from "../kit";
import s from "./readiness.module.css";

type ReadinessFilter = "all" | "buy";

/** How ready a project's materials are: the bar and what it says in words. */
export function ReadinessBar({ r }: { r: Readiness }) {
  const t = useTranslations("readiness");
  const all = r.ready === r.total, words = all ? t("allReady", { n: r.total }) : t("readyOf", { ready: r.ready, total: r.total });
  const coming = r.coming > 0 && t("coming", { n: r.coming }), short = r.short > 0 && t("short", { n: r.short });
  return (
    <Meter size="big" label={t("materials")} value={r.ready} coming={r.coming} max={r.total} left={words} right={all ? t("good") : [coming, short].filter(Boolean).join(", ")}
      hints={{ value: words, coming: t("comingHint", { n: r.coming }), missing: t("shortHint", { n: r.short }) }} />
  );
}

/** Which materials are shown: all, or only what is to buy (or on its way). */
export function ReadinessPick({ r, filter, onFilter }: { r: Readiness; filter: ReadinessFilter; onFilter: (f: ReadinessFilter) => void }) {
  const t = useTranslations("readiness"), size = useDevice() === "laptop" ? "md" : "lg", buy = r.coming + r.short;
  return (
    <Tabs<ReadinessFilter> label={t("show")} size={size} value={filter} onChange={onFilter}
      options={[{ value: "all", label: t("all", { n: r.total }), testId: "filter-all" }, { value: "buy", label: t("buy", { n: buy }), disabled: !buy && filter !== "buy", testId: "filter-buy" }]} />
  );
}

/** Both: the switch at the bar's end, on a narrow place under it. A project's page puts the switch on the line of its tabs instead. */
export const ReadinessStrip = (p: Parameters<typeof ReadinessPick>[0]) => <div className={s.strip}><div className={s.bar}><ReadinessBar r={p.r} /></div><ReadinessPick {...p} /></div>;
