"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { totalOf } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import type { PatternSummary } from "@/editor/types";
import { cx } from "../common/widgets";
import { Icon } from "../common/Icon";
import type { useCost } from "../prices/CostLine";
import s from "./projectPage.module.css";
import { projectStyles as shared } from "../common/projectStyles";
import { Button, formatDate, formatMoney, formatNumber } from "../kit";
import { InlineText } from "./InlineTextView";

/** A label and its value, a row of the list. */
function Row({ label, testId, children }: { label: string; testId?: string; children: ReactNode }) {
  return (
    <>
      <dt>{label}</dt>
      <dd data-testid={testId}>{children}</dd>
    </>
  );
}

/**
 * Under a project's name: what it is (its pattern's size, colours, kit, stitches), how long it'd take at one's usual
 * pace, when it was started and finished, and what it costs — one list, a label on the left, all in one type. What
 * can be changed is changed where it's shown (✎ on hover): the stitches typed (without a pattern), the prices.
 * `showSums`: false for a project that buys nothing (finished, no materials); `cost` is null while it's worked out
 * (its place kept).
 */
export function ProjectInfoView({ p, pattern, canEdit, showSums, cost, takes, pricesDialog, onSaveStitches, onOpenPrices }: {
  p: Project;
  pattern: PatternSummary | undefined;
  canEdit: boolean;
  showSums: boolean;
  cost: ReturnType<typeof useCost>;
  /** How long it would take (its pace card). */
  takes: ReactNode;
  /** The prices dialog, while it's open. */
  pricesDialog: ReactNode;
  onSaveStitches: (v: string) => Promise<unknown>;
  onOpenPrices: () => void;
}) {
  const t = useTranslations("projectsPage");
  const th = useTranslations("home");
  const tp = useTranslations("prices");
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, locale);
  const day = (ms: number) => formatDate(ms, "day", locale);
  const total = totalOf(p);
  const typed = !p.patternId && !p.file;
  const size = pattern ?? p.file;
  const price = (label: "toBuy" | "all") => {
    if (!cost) return " ";
    if (!cost.set) return label === "toBuy" && canEdit ? <Button size="sm" onClick={onOpenPrices} testId="project-prices">{tp("setPrices")}</Button> : <span className={s.factsMuted}>—</span>;
    const c = cost.costs.find((x) => x.label === label)!.cost;
    const text = <>≈ {formatMoney(c.total, cost.prices.currency, locale)}{c.unpriced > 0 && <span className={s.factsMuted}> · {tp("unpriced", { n: c.unpriced })}</span>}</>;
    return canEdit ? <Edit onClick={onOpenPrices} title={tp("open")} testId={label === "toBuy" ? "project-prices" : undefined}>{text}</Edit> : text;
  };
  return (
    <>
      <dl className={s.facts} data-testid="project-facts">
        <Row label={t("factPattern")}>{size ? th("size", { w: size.w, h: size.h }) : <span className={s.factsMuted}>{t(p.patternId ? "patternGone" : "noPattern")}</span>}</Row>
        {/* its colours and stitches, one row (the stitches typed where it has no pattern) */}
        {(p.needs || total || (typed && canEdit)) && (
          <Row label={t("factAmount")}>
            {p.needs && t("coloursN", { n: p.needs.threads.length + p.needs.beads.length })}
            {p.needs && (total || (typed && canEdit)) && " · "}
            {typed && canEdit ? (
              <>
                <InlineText value={p.stitches ? n(p.stitches) : ""} label={t("factStitches")} placeholder={t("addStitchesCount")} after={p.stitches ? t("stitchesWord", { n: p.stitches }) : undefined} numeric canEdit testId="project-stitches"
                  onSave={onSaveStitches} />
              </>
            ) : total ? t("stitchesN", { n: total }) : null}
          </Row>
        )}
        {total ? <Row label={t("factTakes")}>{takes}</Row> : null}
        {p.started && <Row label={t("factStarted")}>{day(p.started)}</Row>}
        {p.finished && p.status === "done" && <Row label={t("factFinished")}>{day(p.finished)}</Row>}
        {showSums && (
          <>
            <Row label={tp("toBuyLabel")} testId="cost-toBuy">{price("toBuy")}</Row>
            <Row label={tp("allLabel")} testId="cost-all">{price("all")}</Row>
          </>
        )}
      </dl>
      {pricesDialog}
    </>
  );
}

/** A value that opens what changes it (a click), ✎ on hover — as InlineText. */
function Edit({ onClick, title, testId, children }: { onClick: () => void; title?: string; testId?: string; children: ReactNode }) {
  return (
    <button type="button" className={cx(shared.inline, shared.opens)} title={title} onClick={onClick} data-testid={testId}>
      <span>{children}</span>
      <Icon name="pencil" size={13} />
    </button>
  );
}
