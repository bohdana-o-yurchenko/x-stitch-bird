"use client";

import { useTranslations } from "next-intl";
import { MAX_FOCUS, type Project } from "@/core/projects/projects";
import { Modal, cx, ui } from "../common/widgets";
import { Button, IconButton, Icon } from "../kit";
import { projectStyles as shared } from "../common/projectStyles";

/** ★ of a project, and the dialog that asks which one of the three in focus leaves. */
export function StarButtonView({ name, on, canEdit, full, others, onToggle, onCloseFull, onReplace }: {
  name: string;
  on: boolean;
  canEdit: boolean;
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
      <IconButton label={t(on ? "unstar" : "star")} className={cx(shared.star, on && shared.starOn)} disabled={!canEdit} aria-pressed={on}
        onClick={onToggle} testId="star">
        <Icon name="star" on={on} />
      </IconButton>
      {full && (
        <Modal title={t("focusFullTitle", { n: MAX_FOCUS })} help="projects#in-focus" onClose={onCloseFull} buttons={[{ label: t("cancel") }]}>
          <p className={ui.hint}>{t("focusFullHint", { name })}</p>
          <ul className={shared.replaceList}>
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
