"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { STATUSES, type Status } from "@/core/projects/projects";
import { cx, frameClass, Icon, Menu, useDevice } from "../kit";
import { STATUS_ICON, StatusSign } from "./StatusSign";
import s from "./status.module.css";

/**
 * A project's status: a field with the status's own sign that opens all of them. `ground`: on a project's page it stands on
 * the chosen tint. `say`: under it what the status means, with its `place` in the queue. Without `onChange` it is only
 * read: the sign and the word. `children` stand beside it (★, ⋯).
 */
export function StatusSelect({ value, onChange, ground, say, place, disabled, children, testId, itemTestId = "status" }: {
  value: Status;
  onChange?: (status: Status) => void;
  ground?: boolean;
  say?: boolean;
  place?: number | null;
  disabled?: boolean;
  children?: ReactNode;
  testId?: string;
  /** Prefix: `<itemTestId>-active`… */
  itemTestId?: string;
}) {
  const t = useTranslations("projectsPage");
  const touch = useDevice() !== "laptop";
  const word = <><StatusSign status={value} /><span className={s.word}>{t(`status_${value}`)}</span></>;
  return (
    <div className={cx(s.status, ground && s.ground)}>
      <div className={s.row}>
        {onChange ? (
          <Menu className={cx(frameClass(touch ? "lg" : "md"), s.field)} name={`${t("status")}: ${t(`status_${value}`)}`} of={t("status")} sign="flag" match disabled={disabled} testId={testId}
            label={<>{word}<Icon name="down" size="sm" className={s.caret} /></>}
            items={STATUSES.map((st) => ({ label: t(`status_${st}`), icon: STATUS_ICON[st], checked: st === value, testId: `${itemTestId}-${st}`, onClick: () => st !== value && onChange(st) }))} />
        ) : <span className={s.still} data-testid={testId}>{word}</span>}
        {children}
      </div>
      {say && (
        <p className={s.say} data-testid="status-hint">
          {place ? <b>{t("placeTitle", { n: place })}. </b> : null}
          {t(value === "kitting" && place ? "statusHint_kittingPlaced" : `statusHint_${value}`)}
        </p>
      )}
    </div>
  );
}
