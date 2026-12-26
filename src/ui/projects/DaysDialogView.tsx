"use client";

import { useLocale, useTranslations } from "next-intl";
import { MAX_RUN, today } from "@/core/projects/progress";
import { Modal, ui } from "../common/widgets";
import { DateField } from "../common/DateField";
import s from "./diary.module.css";
import { projectStyles as shared } from "../common/projectStyles";
import { ButtonGroup, controlClass, fieldClass, formatDate, formatNumber, GroupItem } from "../kit";

/** Days stitched before, said at once: from, to, the crosses each day or in all; the state and the save come in. */
export function DaysDialogView({ from, onFrom, to, onTo, crosses, onCrosses, spread, onSpread, amount, span, days, skipped, first, moves, onSave, onClose }: {
  from: string;
  onFrom: (v: string) => void;
  to: string;
  onTo: (v: string) => void;
  crosses: string;
  onCrosses: (v: string) => void;
  spread: "each" | "total";
  onSpread: (v: "each" | "total") => void;
  amount: number;
  span: number;
  days: { day: string; stitches: number }[];
  skipped: number;
  first: string | undefined;
  /** Its start moves back to the first of these days. */
  moves: boolean;
  onSave: () => Promise<unknown>;
  onClose: () => void;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const longDate = (d: string) => formatDate(d, "dayLong", locale);
  return (
    <Modal title={t("bulkTitle")} help="project#log-crosses" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("addIt"), primary: true, disabled: !days.length, onClick: onSave }]}>
      <div className={s.form} data-testid="days-dialog">
        <div className={shared.npPair}>
          <label className={fieldClass}>{t("bulkFrom")}<DateField value={from} max={to || today()} onChange={onFrom} testId="days-from" /></label>
          <label className={fieldClass}>{t("bulkTo")}<DateField value={to} min={from || undefined} max={today()} onChange={onTo} testId="days-to" /></label>
        </div>
        <div className={s.bulkCrosses}>
          <label className={fieldClass}>{t("bulkCrosses")}<input className={controlClass()} inputMode="numeric" value={crosses} onChange={(e) => onCrosses(e.target.value)} data-testid="days-crosses" /></label>
          <ButtonGroup  label={t("bulkCrosses")}>
            {(["each", "total"] as const).map((v) => (
              <GroupItem key={v} on={spread === v} onClick={() => onSpread(v)} testId={`days-${v}`}>{t(v === "each" ? "bulkEach" : "bulkTotal")}</GroupItem>
            ))}
          </ButtonGroup>
        </div>
        {span > MAX_RUN ? <p className={ui.warn}>{t("bulkTooMany", { n: MAX_RUN })}</p>
          : days.length ? (
            <p className={ui.hint} data-testid="days-summary">
              <b>{t("bulkSummary", { days: days.length, n: formatNumber(days.reduce((a, d) => a + d.stitches, 0), locale) })}</b>
              {skipped > 0 && <> · {t("bulkSkipped", { n: skipped })}</>}
              {moves && <> {t("bulkStarts", { date: longDate(first!) })}</>}
            </p>
          ) : span && amount > 0 ? <p className={ui.hint}>{t("bulkNone")}</p> : null}
      </div>
    </Modal>
  );
}
