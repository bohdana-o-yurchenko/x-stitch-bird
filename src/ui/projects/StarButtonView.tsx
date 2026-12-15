"use client";

import { useTranslations } from "next-intl";
import { MAX_FOCUS, type Project } from "@/core/projects/projects";
import { Icon } from "../common/Icon";
import { Modal, cx, ui } from "../common/widgets";
import { Button, IconButton } from "../kit";
import s from "./projects.module.css";

/** ★ of a project, and the dialog that asks which one of the three in focus leaves. */
export function StarButtonView({ name, on, canEdit, size = 18, full, others, onToggle, onCloseFull, onReplace }: {
  name: string;
  on: boolean;
  canEdit: boolean;
  size?: number;
  full: boolean;
  /** The projects in focus (shown while `full`). */
  others: Project[];
  onToggle: () => void;
  onCloseFull: () => void;
  onReplace: (other: Project) => void;
}) {
  const t = useTranslations("projectsPage");
  return (
    <>
      <IconButton label={t(on ? "unstar" : "star")} className={cx(s.star, on && s.starOn)} disabled={!canEdit} aria-pressed={on}
        onClick={onToggle} testId="star">
        <Icon name={on ? "starOn" : "star"} size={size} />
      </IconButton>
      {full && (
        <Modal title={t("focusFullTitle", { n: MAX_FOCUS })} onClose={onCloseFull} buttons={[{ label: t("cancel") }]}>
          <p className={ui.hint}>{t("focusFullHint", { name })}</p>
          <ul className={s.replaceList}>
            {others.map((q) => (
              <li key={q.id}>
                <span>{q.name}</span>
                <Button size="sm" onClick={() => onReplace(q)} testId="focus-replace">{t("focusReplace")}</Button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  );
}
