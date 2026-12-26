"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Modal, cx, type MenuItem } from "../common/widgets";
import { Icon, iconButtonClass, Menu } from "../kit";
import { projectStyles as shared } from "../common/projectStyles";

/** ⋯ of a project and the dialogs its items open. */
export function ProjectMenuView({ name, items, touch, dialog, linkDialog, onClose, onDelete }: {
  name: string;
  items: MenuItem[];
  /** A touch target (phones and tablets): the ⋯ and its items at 48 px. */
  touch?: boolean;
  dialog: "delete" | "link" | null;
  /** Linking a design, while it's open (connected part). */
  linkDialog: ReactNode;
  onClose: () => void;
  onDelete: () => Promise<void>;
}) {
  const t = useTranslations("projectsPage");
  return (
    <>
      <Menu className={iconButtonClass({ size: touch ? "lg" : "sm" })} size={touch ? "lg" : undefined} title={t("moreFor", { name })} label={<Icon name="dots" />} items={items} />
      {linkDialog}
      {dialog === "delete" && (
        <Modal title={t("deleteTitle", { name })} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("delete"), danger: true, onClick: onDelete }]}>
          <p>{t("deleteBody")}</p>
        </Modal>
      )}
    </>
  );
}
