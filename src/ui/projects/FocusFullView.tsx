"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { MAX_FOCUS } from "@/core/projects/projects";
import { PictureRow } from "../common/LinkRow";
import { Modal, ui } from "../common/widgets";
import { Button } from "../kit";

/** "3 in focus already": the three, each with its picture and Replace. */
export function FocusFullView({ name, onClose, children }: { name: string; onClose: () => void; children: ReactNode }) {
  const t = useTranslations("projectsPage");
  return (
    <Modal icon="star" testId="focus-full" title={t("focusFullTitle", { n: MAX_FOCUS })} help="projects#in-focus" onClose={onClose} buttons={[{ label: t("cancel") }]}>
      <p className={ui.hint}>{t("focusFullHint", { name })}</p>
      <div>{children}</div>
    </Modal>
  );
}

export function LeavingRow({ name, src, onReplace }: { name: string; src: string | null; onReplace: () => void }) {
  const t = useTranslations("projectsPage");
  return <PictureRow src={src} title={name} action={<Button onClick={onReplace} testId="focus-replace">{t("focusReplace")}</Button>} />;
}
