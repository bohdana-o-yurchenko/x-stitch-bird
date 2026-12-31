"use client";

import { useTranslations } from "next-intl";
import { today } from "@/core/projects/progress";
import { NOTE } from "@/core/text/limits";
import { Modal, ui } from "../common/widgets";
import { DateField } from "../common/DateField";
import s from "./diary.module.css";
import { Button, Check, Field, NumberField, Tabs, TextField } from "../kit";
import type { LogMode } from "./useLogDialog";

/** Logging a day (or changing one): the form; its state and its save come in. */
export function LogDialogView({ editing, total, mode, onMode, day, onDay, value, onValue, withTime, onWithTime, minutes, onMinutes, note, onNote, v, stitches, ok, onSave, onClose }: {
  /** Changing a day already logged (the mode is then fixed). */
  editing: boolean;
  total: number | null;
  mode: LogMode;
  onMode: (m: LogMode) => void;
  day: string;
  onDay: (d: string) => void;
  value: string;
  onValue: (v: string) => void;
  withTime: boolean;
  onWithTime: (v: boolean) => void;
  minutes: string;
  onMinutes: (v: string) => void;
  note: string;
  onNote: (v: string) => void;
  /** The value typed, as a number. */
  v: number;
  /** The day's crosses it comes to. */
  stitches: number;
  ok: boolean;
  onSave: () => Promise<unknown>;
  onClose: () => void;
}) {
  const t = useTranslations("projectsPage");
  // a wrong answer is said under the field, the main button off
  const wrong = mode === "percent" && v > 100 ? t("logOver100")
    : mode !== "today" && v > 0 && (total || mode === "total") && stitches <= 0 ? t("logNotMore") : null;
  return (
    <Modal icon={editing ? "edit" : "needle"} testId="log-crosses" title={editing ? t("editDay") : t("logTitle")} help="project#log-crosses" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, disabled: !ok, onClick: onSave }]}>
      <div className={s.form} data-testid="log-dialog">
        {!editing && (
          <Tabs label={t("logHow")} value={mode} onChange={onMode}
            options={(["today", "total", "percent"] as const).map((m) => ({ value: m, label: t(`logMode_${m}`), testId: `log-mode-${m}` }))} />
        )}
        <Field label={t(`logField_${mode}`)} error={wrong}
          hint={mode !== "today" && v > 0 && stitches > 0 && (total || mode === "total") ? t("logMeans", { n: stitches }) : mode === "percent" && !total ? t("logNoTotal") : undefined}>
          <TextField inputMode="decimal" autoFocus value={value} onChange={onValue} testId="log-value" />
        </Field>
        {mode === "today" && (
          <div className={s.quick}>
            {[10, 100, 500].map((n) => <Button key={n} onClick={() => onValue(String(v + n))} testId={`log-add-${n}`}>+{n}</Button>)}
          </div>
        )}
        <Field label={t("logDay")}>
          <DateField value={day} max={today()} onChange={onDay} testId="log-day" />
        </Field>
        <Check onChange={(v) => onWithTime(v)} testId="log-with-time" checked={withTime}>
          {t("logTime")}
        </Check>
        {withTime && (
          <div className={s.minutes}>
            <NumberField min={0} max={1440} testId="log-minutes" label={t("logMinutes")} value={minutes} onChange={(v) => onMinutes(v)} />
            <span className={ui.hint}>{t("logMinutesUnit")}</span>
          </div>
        )}
        <Field label={t("logNote")}>
          <TextField maxLength={NOTE} testId="log-note" placeholder={t("logNoteExample")} value={note} onChange={onNote} />
        </Field>
      </div>
    </Modal>
  );
}
