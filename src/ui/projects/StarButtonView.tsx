"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { IconButton } from "../kit";

/** ★ of a project, and the dialog that asks which one of the three in focus leaves. */
export function StarButtonView({ on, canEdit, full, onToggle }: {
  on: boolean;
  canEdit: boolean;
  /** The dialog, while three are in focus already (connected part). */
  full: ReactNode;
  onToggle: () => void;
}) {
  const t = useTranslations("projectsPage");
  return (
    <>
      <IconButton icon="star" label={t(on ? "unstar" : "star")} variant={on ? "accent" : "quiet"} disabled={!canEdit} pressed={on} onClick={onToggle} testId="star" />
      {full}
    </>
  );
}
