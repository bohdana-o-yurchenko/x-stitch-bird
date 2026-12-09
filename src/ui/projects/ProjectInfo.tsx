"use client";

import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { totalOf } from "@/core/projects/progress";
import type { PriceLine } from "@/core/stash/prices";
import type { Project } from "@/core/projects/projects";
import { projectsStore } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { cx } from "../common/widgets";
import { Icon } from "../common/Icon";
import { useCost } from "../prices/CostLine";
import { PricesDialog } from "../prices/PricesDialog";
import { money } from "../prices/usePrices";
import { StitchesPlan } from "./Progress";
import s from "./projects.module.css";
import { controlClass } from "../kit";
import { NAME } from "@/core/text/limits";

type Sums = { label: "toBuy" | "all"; lines: PriceLine[] }[];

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
 * `sums`: none for a project that buys nothing (finished, no materials); null while it's worked out (its place kept).
 */
export function ProjectInfo({ p, pattern, canEdit, sums }: { p: Project; pattern: PatternSummary | undefined; canEdit: boolean; sums: Sums | null | undefined }) {
  const t = useTranslations("projectsPage");
  const th = useTranslations("home");
  const tp = useTranslations("prices");
  const locale = useLocale();
  const cost = useCost(sums ?? null);
  const [pricing, setPricing] = useState(false);
  const n = (v: number) => v.toLocaleString(locale);
  const day = (ms: number) => new Date(ms).toLocaleDateString(locale);
  const total = totalOf(p);
  const typed = !p.patternId && !p.file;
  const size = pattern ?? p.file;
  const price = (label: "toBuy" | "all") => {
    if (!cost) return "\u00a0";
    if (!cost.set) return label === "toBuy" && canEdit ? <Edit onClick={() => setPricing(true)} empty testId="project-prices">{tp("setPrices")}</Edit> : <span className={s.factsMuted}>—</span>;
    const c = cost.costs.find((x) => x.label === label)!.cost;
    const text = <>≈ {money(c.total, cost.prices.currency, locale)}{c.unpriced > 0 && <span className={s.factsMuted}> · {tp("unpriced", { n: c.unpriced })}</span>}</>;
    return canEdit ? <Edit onClick={() => setPricing(true)} title={tp("open")} testId={label === "toBuy" ? "project-prices" : undefined}>{text}</Edit> : text;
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
                  onSave={(v) => {
                    const k = Math.round(Number(v.replace(/[\s\u00a0]/g, "")));
                    return projectsStore.update(p.id, { stitches: k > 0 ? k : undefined });
                  }} />
              </>
            ) : total ? t("stitchesN", { n: total }) : null}
          </Row>
        )}
        {p.kit && <Row label={t("factKit")}>{p.kit}</Row>}
        {total ? <Row label={t("factTakes")}><StitchesPlan p={p} /></Row> : null}
        {p.started && <Row label={t("factStarted")}>{day(p.started)}</Row>}
        {p.finished && p.status === "done" && <Row label={t("factFinished")}>{day(p.finished)}</Row>}
        {sums !== undefined && (
          <>
            <Row label={tp("toBuyLabel")} testId="cost-toBuy">{price("toBuy")}</Row>
            <Row label={tp("allLabel")} testId="cost-all">{price("all")}</Row>
          </>
        )}
      </dl>
      {pricing && cost && <PricesDialog prices={cost.prices} keys={cost.keys} onClose={() => setPricing(false)} />}
    </>
  );
}

/** A value that opens what changes it (a click), ✎ on hover — as InlineText. */
function Edit({ onClick, title, empty, testId, children }: { onClick: () => void; title?: string; empty?: boolean; testId?: string; children: ReactNode }) {
  return (
    <button type="button" className={cx(s.inline, empty && s.inlineEmpty)} title={title} onClick={onClick} data-testid={testId}>
      <span>{children}</span>
      <Icon name="pencil" size={13} />
    </button>
  );
}

/** Text shown as it is, edited where it is (a click): Enter or leaving it saves, Esc puts it back. */
export function InlineText({ value, after, label, placeholder, canEdit, required, numeric, testId, max = NAME, onSave }: {
  value: string;
  /** Said after the value, not edited (a unit). */
  after?: string;
  label: string;
  placeholder?: string;
  canEdit: boolean;
  required?: boolean;
  numeric?: boolean;
  testId?: string;
  /** The longest it may be (B68 §12). */
  max?: number;
  onSave: (v: string) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  if (!canEdit) return value ? <span>{after ? `${value} ${after}` : value}</span> : null;
  if (editing === null)
    return (
      <button type="button" className={cx(s.inline, !value && s.inlineEmpty)} onClick={() => setEditing(value)} title={label} aria-label={`${label}: ${value || placeholder || ""}`} data-testid={testId}>
        {value ? (after ? `${value} ${after}` : value) : placeholder}
        <Icon name="pencil" size={13} />
      </button>
    );
  const done = (save: boolean) => {
    const v = editing.trim();
    setEditing(null);
    if (save && v !== value && (v || !required)) void onSave(v);
  };
  return (
    <input className={cx(controlClass(), s.inlineInput)} autoFocus maxLength={max} value={editing} aria-label={label} placeholder={placeholder} inputMode={numeric ? "numeric" : undefined} data-testid={testId ? `${testId}-input` : undefined}
      onChange={(e) => setEditing(e.target.value)} onBlur={() => done(true)} onKeyDown={(e) => {
        if (e.key === "Enter") done(true);
        if (e.key === "Escape") done(false);
      }} />
  );
}

