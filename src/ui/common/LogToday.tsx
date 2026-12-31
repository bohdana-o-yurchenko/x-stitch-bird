"use client";

import { useTranslations } from "next-intl";
import { Button, cx, Icon, NumberField, Tabs } from "../kit";
import s from "./logToday.module.css";

/** What the + buttons add to the amount. */
const STEPS = [10, 100, 500];

/**
 * Today's crosses, the one control for them: an amount, in crosses or (its size known) in percent; + 10, 100, 500 add to
 * the amount, only "Add" (or Enter) saves. `word`: "Today" with its needle beside or over it, where no title says it.
 * `row`: all in one line (a project's page on the laptop).
 */
export function LogToday({ value, onChange, by, onBy, adds, busy, onAdd, word, row, size }: {
  /** What is typed. */
  value: string;
  onChange: (value: string) => void;
  by: "crosses" | "percent";
  /** None: how many it has isn't known, so no percent. */
  onBy?: (by: "crosses" | "percent") => void;
  /** The crosses it comes to; 0 or less: nothing to add. */
  adds: number;
  busy?: boolean;
  onAdd: () => void;
  word?: "side" | "top";
  row?: boolean;
  size?: "md" | "lg";
}) {
  const t = useTranslations("projectsPage");
  const percent = by === "percent", typed = Number(value.replace(",", ".")) || 0;
  const name = word && <b className={s.word}><Icon name="needle" />{t(percent ? "nowAt" : "todayWordTitle")}</b>;
  return (
    <form className={cx(s.log, row && s.row)} role="group" aria-label={t("logTodayTitle")} onSubmit={(e) => {
      e.preventDefault();
      if (adds > 0 && !busy) onAdd();
    }}>
      {word === "top" && name}
      <div className={s.amount}>
        {word === "side" && name}
        <NumberField size={size} className={s.field} min={0} step="any" label={t(percent ? "logPercent" : "logTodayTitle")} placeholder={t(percent ? "percentPlaceholder" : "crossesPlaceholder")} unit={percent ? "%" : undefined}
          value={value} onChange={onChange} disabled={busy} testId="quick-log" />
        {onBy && (
          <Tabs size={size} label={t("logHow")} value={by} onChange={onBy} disabled={busy}
            options={[{ value: "crosses", label: t("unitCrosses"), testId: "quick-crosses" }, { value: "percent", label: "%", testId: "quick-percent" }]} />
        )}
      </div>
      <div className={s.buttons}>
        {percent
          ? <span className={s.says} role="status">{typed > 0 && t(adds > 0 ? "logMeansToday" : "logNotMoreToday", { n: adds })}</span>
          : STEPS.map((n) => <Button key={n} size={size} disabled={busy} onClick={() => onChange(String(typed + n))} testId={`quick-log-${n}`}>+{n}</Button>)}
        <Button type="submit" variant="primary" size={size} busy={busy} disabled={adds <= 0} testId="quick-log-add">{t("addIt")}</Button>
      </div>
    </form>
  );
}
