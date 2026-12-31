"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { PatternSummary } from "@/editor/types";
import { Modal, ui } from "../common/widgets";

/** Link a design of the account to a project that had none: its needs come from the design from then on. */
export function LinkDesignView({ picked, onLink, onClose, children }: {
  picked: PatternSummary | null;
  onLink: (p: PatternSummary) => Promise<void>;
  onClose: () => void;
  /** The designs to pick from. */
  children: ReactNode;
}) {
  const t = useTranslations("projectsPage");
  return (
    <Modal icon="chain" testId="link-design" title={t("linkPattern")} help="projects#project-menu" wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("link"), primary: true, disabled: !picked, onClick: () => picked && onLink(picked) }]}>
      <p className={ui.hint}>{t("linkHint")}</p>
      {children}
    </Modal>
  );
}
