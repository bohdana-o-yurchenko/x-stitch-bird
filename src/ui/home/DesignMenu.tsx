"use client";

import { useTranslations } from "next-intl";
import { Icon, iconButtonClass, Menu } from "../kit";
import { DeleteDesignDialog } from "./dialogs/DeleteDesignDialog";
import { PhotosDesignDialog } from "./dialogs/PhotosDesignDialog";
import { RenameDesignDialog } from "./dialogs/RenameDesignDialog";
import { useDesignMenu, type DesignMenuProps } from "./useDesignMenu";

/**
 * ⋯ — every action on a saved pattern (SPEC §15.37), the same on the Continue card, in the gallery and the list:
 * open, download its .xbird, rename, duplicate, its photos, keep it in the account, delete.
 */
export function DesignMenu(props: DesignMenuProps) {
  const t = useTranslations("home");
  const { items, dialog, closeDialog } = useDesignMenu(props);
  const { p, lib, onChanged } = props;
  return (
    <>
      <Menu className={iconButtonClass({ size: "sm" })} title={t("more", { name: p.name })} label={<Icon name="dots" />} items={items} />
      {dialog === "rename" && <RenameDesignDialog p={p} lib={lib} onClose={closeDialog} onDone={onChanged} />}
      {dialog === "photos" && <PhotosDesignDialog p={p} lib={lib} onClose={closeDialog} onDone={onChanged} />}
      {dialog === "delete" && <DeleteDesignDialog p={p} lib={lib} onClose={closeDialog} onDone={onChanged} />}
    </>
  );
}
