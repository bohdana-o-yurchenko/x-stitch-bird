"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Modal, type MenuItem } from "../common/widgets";
import { MoreMenu } from "../kit";

/** ⋯ of a project and the dialogs its items open. */
export function ProjectMenuView({ name, items, dialog, linkDialog, onClose, onDelete }: {
  name: string;
  items: MenuItem[];
  dialog: "delete" | "link" | null;
  /** Linking a design, while it's open (connected part). */
  linkDialog: ReactNode;
  onClose: () => void;
  onDelete: () => Promise<void>;
}) {
  const t = useTranslations("projectsPage");
  return (
    <>
      <MoreMenu testId="project-more" label={t("moreFor", { name })} of={name} items={items} />
      {linkDialog}
      {dialog === "delete" && (
        <Modal narrow icon="trash" testId="delete-project" title={t("deleteTitle", { name })} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("delete"), danger: true, onClick: onDelete }]}>
          <p>{t("deleteBody")}</p>
        </Modal>
      )}
    </>
  );
}
