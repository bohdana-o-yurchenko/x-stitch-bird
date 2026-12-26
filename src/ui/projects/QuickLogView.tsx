"use client";

import { useTranslations } from "next-intl";
import { cx, ui } from "../common/widgets";
import { projectStyles as shared } from "../common/projectStyles";
import { Button, ButtonGroup, controlClass, GroupItem } from "../kit";

/** Today's crosses typed and added — no dialog; with a total, by percent too. */
export function QuickLogView({ id, compact, v, onChange, pct, onPct, hasTotal, byPct, value, n, ok, onAdd }: {
  /** The project's id (the input's label). */
  id: string;
  compact?: boolean;
  v: string;
  onChange: (v: string) => void;
  pct: boolean;
  onPct: (pct: boolean) => void;
  hasTotal: boolean;
  byPct: boolean;
  value: number;
  /** The crosses it adds. */
  n: number;
  ok: boolean;
  onAdd: () => void;
}) {
  const t = useTranslations("projectsPage");
  return (
    <form className={cx(shared.quickLog, compact && shared.quickLogCompact)} onSubmit={(e) => {
      e.preventDefault();
      onAdd();
    }}>
      <label htmlFor={`today-${id}`}>{t(byPct ? "nowAt" : "todayPlus")}</label>
      <input id={`today-${id}`} className={cx(controlClass(), shared.quickInput)} inputMode="decimal" placeholder={t(byPct ? "percentPlaceholder" : "crossesPlaceholder")} value={v} onChange={(e) => onChange(e.target.value)} data-testid="quick-log" />
      {hasTotal && !compact && (
        <ButtonGroup className={shared.quickUnit} label={t("logHow")}>
          <GroupItem on={!pct} onClick={() => onPct(false)} testId="quick-crosses">{t("unitCrosses")}</GroupItem>
          <GroupItem on={pct} onClick={() => onPct(true)} testId="quick-percent">%</GroupItem>
        </ButtonGroup>
      )}
      <Button type="submit" variant="primary" className={shared.quickAdd} disabled={!ok} testId="quick-log-add">{t("addIt")}</Button>
      {byPct && value > 0 && <small className={ui.hint}>{n > 0 ? t("logMeans", { n }) : t("logNotMore")}</small>}
    </form>
  );
}
