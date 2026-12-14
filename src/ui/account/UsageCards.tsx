"use client";

import { useLocale, useTranslations } from "next-intl";
import { PLAN_LIMITS } from "@/core/access/access";
import type { RoomNow } from "../common/usage";
import { cx, ui } from "../common/widgets";
import { Card } from "../kit";
import s from "./accountPage.module.css";

const NEARLY_FULL = 0.8;
const mb = (bytes: number) => (bytes ? Math.max(0.1, Math.round(bytes / 104857.6) / 10) : 0);

/**
 * What the account holds against its limits (SPEC §15.38, BACKLOG B62): the patterns as a bar, and the space as one
 * bar split by what takes it — references, then projects' photos and pattern files. Amber from 80 %, red when full,
 * with what to do about it — and, near full, more room with Pro.
 */
export function UsageCard({ usage }: { usage: RoomNow }) {
  const t = useTranslations("accountPage");
  const locale = useLocale();
  const maxMb = Math.round(usage.maxBytes / 1048576);
  // what only projects take, as last read; the rest is the patterns' — with what's on its way from here
  const files = Math.min(usage.projectFiles ?? 0, usage.bytes), refs = usage.bytes - files;
  const patternShare = Math.min(1, usage.patterns / usage.maxPatterns), spaceShare = Math.min(1, usage.bytes / usage.maxBytes);
  const time = usage.checked ? new Date(usage.checked).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const level = (share: number) => (share >= 1 ? "full" : share >= NEARLY_FULL ? "high" : "ok");
  const nearlyFull = patternShare >= NEARLY_FULL || spaceShare >= NEARLY_FULL;
  const width = (bytes: number) => `${Math.min(100, Math.max((bytes / usage.maxBytes) * 100, bytes ? 1 : 0))}%`;
  const spaceText = t("usageOfMb", { n: mb(usage.bytes), max: maxMb });
  return (
    <Card className={s.card} testId="account-space">
      {/* when it was read, beside the title: going offline changes its words, not the card's height (B65) */}
      <div className={s.cardHead}>
        <h2>{t("usageTitle")}</h2>
        <span className={cx(ui.hint, s.checked)} data-testid="account-space-checked">{usage.local ? t("usageLocal", { time }) : t("usageChecked", { time })}</span>
      </div>
      <div className={s.meter} data-level={level(spaceShare)} data-testid="account-space-photos">
        <div className={s.meterHead}>
          <span>{t("usageSpace")}</span>
          <span className={s.meterValue}>{spaceText}</span>
        </div>
        <div className={cx(s.meterTrack, s.meterSplit)} role="progressbar" aria-label={t("usageSpace")} aria-valuemin={0} aria-valuemax={usage.maxBytes} aria-valuenow={usage.bytes} aria-valuetext={spaceText}>
          <div className={s.meterFill} style={{ width: width(refs) }} />
          {files > 0 && <div className={cx(s.meterFill, s.meterFill2)} style={{ width: width(files) }} />}
        </div>
        <div className={s.legend}>
          <span><i className={s.key} />{t("usageReferences", { n: mb(refs) })}</span>
          <span><i className={cx(s.key, s.key2)} />{t("usageProjectFiles", { n: mb(files) })}</span>
        </div>
      </div>
      <div className={s.meter} data-level={level(patternShare)} data-testid="account-space-patterns">
        <div className={s.meterHead}>
          <span>{t("usagePatterns")}</span>
          <span className={s.meterValue}>{t("usageOf", { n: usage.patterns, max: usage.maxPatterns })}</span>
        </div>
        <div className={s.meterTrack} role="progressbar" aria-label={t("usagePatterns")} aria-valuemin={0} aria-valuemax={usage.maxPatterns} aria-valuenow={usage.patterns}>
          <div className={s.meterFill} style={{ width: `${Math.max(patternShare * 100, usage.patterns ? 1.5 : 0)}%` }} />
        </div>
      </div>
      <p className={cx(ui.hint, nearlyFull && s.meterWarn)} data-testid="account-space-hint">
        {nearlyFull && <b>{t("usageNearlyFull")} </b>}
        {t("usageHint")}
        {nearlyFull && usage.plan !== "pro" && <> <a href="#plan" className={s.more} data-testid="more-space">{t("moreSpace")}</a></>}
      </p>
    </Card>
  );
}

/** Free and Pro side by side (BACKLOG B62): the same app, Pro gives more room. Payments come later. */
export function PlanCard({ plan }: { plan: "free" | "pro" }) {
  const t = useTranslations("accountPage");
  const plans = [
    { id: "free", lines: [t("planPatterns", { n: PLAN_LIMITS.free.patterns }), t("planSpace", { n: Math.round(PLAN_LIMITS.free.photos / 1048576) }), t("planEverything")] },
    { id: "pro", lines: [t("planPatterns", { n: PLAN_LIMITS.pro.patterns }), t("planSpaceGb", { n: Math.round(PLAN_LIMITS.pro.photos / 1073741824) }), t("planEverything")] },
  ] as const;
  return (
    <Card className={s.card} id="plan" testId="account-plan">
      <h2>{t("planTitle")}</h2>
      <p className={ui.hint}>{t("planHint")}</p>
      <div className={s.plans}>
        {plans.map((p) => (
          <div key={p.id} className={cx(s.plan, plan === p.id && s.planOn)} data-testid={`plan-${p.id}`}>
            <div className={s.planHead}>
              <b>{t(`plan_${p.id}`)}</b>
              {plan === p.id && <span className={s.planMark}>{t("planYours")}</span>}
            </div>
            <ul className={s.planLines}>{p.lines.map((l) => <li key={l}>{l}</li>)}</ul>
            {p.id === "pro" && plan !== "pro" && <p className={s.planSoon}>{t("planSoon")}</p>}
          </div>
        ))}
      </div>
    </Card>
  );
}
