"use client";

import { useTranslations } from "next-intl";
import { ConfirmDelete, ui } from "../../common/widgets";
import { KeyIcon } from "../../common/KeyIcon";
import { useDeleteEntry } from "./useSimpleDialogs";

/** Deleting a key entry, used or not, names it and says what happens to its stitches. */
export function DeleteEntryDialog({ index, count, onClose }: { index: number; count: number; onClose: () => void }) {
  const t = useTranslations("dialogs");
  const { slot, title, sub, remove } = useDeleteEntry(index);
  return (
    <ConfirmDelete title={t("deleteEntryTitle", { title })} confirm={t("delete")} onConfirm={remove} onClose={onClose}>
      <div className={ui.row} style={{ flexWrap: "nowrap", gap: 12 }}>
        {slot && <KeyIcon slot={slot} size={36} />}
        <div><b>{title}</b><div className={ui.hint}>{sub}</div></div>
      </div>
      <p className={ui.hint}>{count ? t("deleteEntryUsed", { count }) : t("deleteEntryUnused")}</p>
    </ConfirmDelete>
  );
}
