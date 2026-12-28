"use client";

import { useTranslations } from "next-intl";
import { roomLevel } from "@/core/access/room";
import { mb } from "@/core/text/bytes";
import { useFormat } from "../common/useFormat";
import type { RoomNow } from "../common/usage";
import { Card, Meter } from "../kit";
import { PlanCard } from "./PlanCard";
import s from "./accountPage.module.css";

const bold = (c: React.ReactNode) => <b>{c}</b>;

/**
 * What the account holds against its limits (SPEC §15.38, BACKLOG B62): the space as one bar split by what takes it —
 * references, then projects' photos and pattern files — and the designs as a bar. Amber when nearly full (over 75 %), red when
 * full, with what to do about it — and, near full, more room with Pro.
 */
export function UsageCard({ usage }: { usage: RoomNow }) {
  const t = useTranslations("accountPage");
  const f = useFormat();
  const inMb = (bytes: number) => f.number(mb(bytes));
  // what only projects take, as last read; the rest is the patterns' — with what's on its way from here
  const files = Math.min(usage.projectFiles ?? 0, usage.bytes), refs = usage.bytes - files;
  const patternShare = Math.min(1, usage.patterns / usage.maxPatterns), spaceShare = Math.min(1, usage.bytes / usage.maxBytes);
  const at = usage.checked;
  const time = !at ? "" : f.isToday(at) ? t("todayAt", { time: f.date(at, "time") }) : f.date(at, "dateTime", { year: false });
  const nearlyFull = roomLevel(patternShare) !== "ok" || roomLevel(spaceShare) !== "ok";
  return (
    // when it was read, beside the title: going offline changes its words (B65)
    <Card block icon="cloud" title={t("usageTitle")} className={s.room} testId="account-space"
      meta={<span data-testid="account-space-checked">{usage.local ? t("usageLocal", { time }) : t("usageChecked", { time })}</span>}>
      <Meter testId="account-space-photos" className={s.space} size="big" label={t("usageSpace")} words="head" limit left={t("usageSpace")}
        right={<span>{t.rich("usageOfMb", { n: inMb(usage.bytes), max: inMb(usage.maxBytes), b: bold })}</span>} max={usage.maxBytes} value={usage.bytes}
        split={[{ label: t("usageReferences", { n: inMb(refs) }), value: refs }, { label: t("usageProjectFiles", { n: inMb(files) }), value: files }]} />
      <Meter testId="account-space-patterns" className={s.designs} label={t("usagePatterns")} words="head" limit left={t("usagePatterns")}
        right={<span>{t.rich("usageOf", { n: f.number(usage.patterns), max: f.number(usage.maxPatterns), b: bold })}</span>} max={usage.maxPatterns} value={usage.patterns} />
      <p className={s.hint} data-testid="account-space-hint">
        {nearlyFull && <b>{t("usageNearlyFull")} </b>}
        {t("usageHint")}
        {nearlyFull && usage.plan !== "pro" && <> <a href="#plan" className={s.more} data-testid="more-space">{t("moreSpace")}</a></>}
      </p>
    </Card>
  );
}

/** Free and Pro side by side (BACKLOG B62): the same app, Pro gives more room. Payments come later. */
export function PlanSection({ plan }: { plan: "free" | "pro" }) {
  const t = useTranslations("accountPage");
  return (
    <Card section icon="set" title={t("planTitle")} id="plan" className={s.section} testId="account-plan">
      <p className={s.why}>{t("planHint")}</p>
      <div className={s.plans}>
        <PlanCard plan="free" yours={plan === "free"} />
        <PlanCard plan="pro" yours={plan === "pro"} soon={plan !== "pro"} />
      </div>
    </Card>
  );
}
