"use client";

import { useTranslations } from "next-intl";
import { PLAN_LIMITS } from "@/core/access/access";
import { mb } from "@/core/text/bytes";
import { useFormat } from "../common/useFormat";
import { cx, Icon, Tag } from "../kit";
import s from "./planCard.module.css";

/** One plan (canvas "PlanCard"): its name, the same three lines in the same order. `yours`: tinted and said so; `soon`: not there yet. */
export function PlanCard({ plan, yours, soon }: { plan: "free" | "pro"; yours?: boolean; soon?: boolean }) {
  const t = useTranslations("accountPage");
  const f = useFormat();
  const limits = PLAN_LIMITS[plan];
  const lines = [
    t("planPatterns", { n: limits.patterns }),
    plan === "pro" ? t("planSpaceGb", { n: f.number(Math.round(limits.photos / 1073741824)) }) : t("planSpace", { n: f.number(mb(limits.photos)) }),
    t("planEverything"),
  ];
  return (
    <div className={cx(s.plan, yours && s.yours)} data-testid={`plan-${plan}`}>
      <div className={s.head}>
        <b>{t(`plan_${plan}`)}</b>
        {yours && <Tag tone="accent">{t("planYours")}</Tag>}
      </div>
      <ul className={s.lines}>{lines.map((l) => <li key={l}><Icon name="check" /><span>{l}</span></li>)}</ul>
      {soon && <p className={s.soon}>{t("planSoon")}</p>}
    </div>
  );
}
