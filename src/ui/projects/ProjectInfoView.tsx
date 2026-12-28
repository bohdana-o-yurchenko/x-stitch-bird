"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { totalOf } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import type { PatternSummary } from "@/editor/types";
import type { useCost } from "../prices/CostLine";
import s from "./projectPage.module.css";
import { Button, formatDate, formatMoney, formatNumber } from "../kit";
import { boldNumbers, Facts } from "../common/Facts";
import { InlineOpen, InlineText } from "../common/InlineText";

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
  const day = (ms: number) => formatDate(ms, "dayLong", locale);
  const total = totalOf(p);
  const typed = !p.patternId && !p.file;
  const size = pattern ?? p.file;
  const costOf = (label: "toBuy" | "all") => cost?.costs.find((x) => x.label === label)?.cost;
  const price = (label: "toBuy" | "all") => {
    if (!cost) return " ";
    if (!cost.set) return label === "toBuy" && canEdit ? <Button size="sm" onClick={onOpenPrices} testId="project-prices">{tp("setPrices")}</Button> : "—";
    const text = `≈ ${formatMoney(costOf(label)!.total, cost.prices.currency, locale)}`;
    return canEdit ? <InlineOpen onClick={onOpenPrices} title={tp("open")} testId={label === "toBuy" ? "project-prices" : undefined}>{text}</InlineOpen> : text;
  };
  const unpriced = (label: "toBuy" | "all") => (cost?.set && costOf(label)!.unpriced > 0 ? tp("unpriced", { n: costOf(label)!.unpriced }) : undefined);
  const colours = p.needs && t("coloursN", { n: p.needs.threads.length + p.needs.beads.length });
  return (
    <div className={s.facts}>
      <Facts testId="project-facts" rows={[
        { icon: "grid", label: t("factPattern"), value: size ? boldNumbers(th("size", { w: size.w, h: size.h })) : t(p.patternId ? "patternGone" : "noPattern") },
        // its colours and stitches, one row (the stitches typed where it has no pattern)
        (!!p.needs || !!total || (typed && canEdit)) && { icon: "stitch", label: t("factAmount"), value: <>
          {colours && boldNumbers(colours)}
          {colours && (total || (typed && canEdit)) && ", "}
          {typed && canEdit ? (
            <InlineText value={p.stitches ? n(p.stitches) : ""} label={t("factStitches")} placeholder={t("addStitchesCount")} after={p.stitches ? t("stitchesWord", { n: p.stitches }) : undefined} numeric canEdit testId="project-stitches"
              onSave={onSaveStitches} />
          ) : total ? boldNumbers(t("stitchesN", { n: total })) : null}
        </> },
        total && takes ? { icon: "clock", label: t("factTakes"), value: takes } : null,
        p.started ? { icon: "cal", label: t("factStarted"), value: <b>{day(p.started)}</b> } : null,
        p.finished && p.status === "done" ? { icon: "done", label: t("factFinished"), value: <b>{day(p.finished)}</b> } : null,
      ]} />
      {showSums && (
        <Facts sum rows={[
          { icon: "cart", label: tp("toBuyLabel"), value: price("toBuy"), note: unpriced("toBuy"), testId: "cost-toBuy" },
          { icon: "spool", label: tp("allLabel"), value: price("all"), note: unpriced("all"), testId: "cost-all" },
        ]} />
      )}
      {pricesDialog}
    </div>
  );
}
