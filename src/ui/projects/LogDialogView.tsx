"use client";

import { useTranslations } from "next-intl";
import { today } from "@/core/projects/progress";
import { NOTE } from "@/core/text/limits";
import { Modal, ui } from "../common/widgets";
import { DateField } from "../common/DateField";
import s from "./diary.module.css";
import { ButtonGroup, Checkbox, controlClass, fieldClass, GroupItem, NumberField } from "../kit";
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
  return (
    <Modal title={editing ? t("editDay") : t("logTitle")} help="project#log-crosses" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, disabled: !ok, onClick: onSave }]}>
      <div className={s.form} data-testid="log-dialog">
        {!editing && (
          <ButtonGroup  label={t("logHow")}>
            {(["today", "total", "percent"] as const).map((m) => (
              <GroupItem key={m} on={mode === m} onClick={() => onMode(m)} testId={`log-mode-${m}`}>{t(`logMode_${m}`)}</GroupItem>
            ))}
          </ButtonGroup>
        )}
        <label className={fieldClass}>
          {t(`logField_${mode}`)}
          <input className={controlClass()} inputMode="decimal" autoFocus value={value} onChange={(e) => onValue(e.target.value)} data-testid="log-value" />
        </label>
        {mode !== "today" && v > 0 && (total || mode === "total") && <p className={ui.hint}>{stitches > 0 ? t("logMeans", { n: stitches }) : t("logNotMore")}</p>}
        {mode === "percent" && !total && <p className={ui.hint}>{t("logNoTotal")}</p>}
        <label className={fieldClass}>
          {t("logDay")}
          <DateField value={day} max={today()} onChange={onDay} testId="log-day" />
        </label>
        <Checkbox onChange={(v) => onWithTime(v)} checked={withTime}>
          {t("logTime")}
        </Checkbox>
        {withTime && (
          <label className={fieldClass}>
            {t("logMinutes")}
            <NumberField min={0} max={1440} value={minutes} onChange={(v) => onMinutes(v)} />
          </label>
        )}
        <label className={fieldClass}>
          {t("logNote")}
          <input className={controlClass()} maxLength={NOTE} placeholder={t("logNoteExample")} value={note} onChange={(e) => onNote(e.target.value)} />
        </label>
      </div>
    </Modal>
  );
}
