"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Readiness } from "@/core/projects/readiness";
import { ButtonGroup, cx, MeterBar, StatusDot } from "../kit";
import { HelpLink } from "./HelpLink";
import s from "./readiness.module.css";

type ReadinessFilter = "all" | "buy";

/** How ready a project's materials are: the headline, the meter, All / To buy. `compact`: without the bar (stitching). */
export function ReadinessStrip({ r, filter, onFilter, compact, action }: { r: Readiness; filter: ReadinessFilter; onFilter: (f: ReadinessFilter) => void; compact?: boolean; /** What to do now that it's ready. */ action?: ReactNode }) {
  const t = useTranslations("readiness");
  const all = r.ready === r.total;
  const rest = [r.coming > 0 && t("coming", { n: r.coming }), r.short > 0 && t("short", { n: r.short })].filter(Boolean).join(" · ");
  return (
    <div className={cx(s.strip, compact && s.compact)} data-testid="readiness">
      <div className={s.head}>
        <b>{all && <StatusDot kind="ok" />}{all ? t("allReady", { n: r.total }) : t("readyOf", { ready: r.ready, total: r.total })}<HelpLink to="project#readiness" /></b>
        <small>{all ? t("good") : rest}</small>
      </div>
      {!compact && <MeterBar className={s.bar} parts={{ have: r.ready, coming: r.coming, missing: r.short }} />}
      <span className={s.end}>
        {action}
        <ButtonGroup<ReadinessFilter> look="round" label={t("show")} value={filter} onChange={onFilter}
          options={[{ value: "all", label: t("all", { n: r.total }), testId: "filter-all" }, { value: "buy", label: t("buy", { n: r.coming + r.short }), testId: "filter-buy" }]} />
      </span>
    </div>
  );
}
