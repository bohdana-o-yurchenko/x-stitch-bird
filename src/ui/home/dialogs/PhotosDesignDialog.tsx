"use client";

import { useTranslations } from "next-intl";
import { mb } from "@/core/text/bytes";
import { Async } from "../../common/Async";
import { Modal, ui } from "../../common/widgets";
import { Button, Preview, RowsSkeleton } from "../../kit";
import { useDesignPhotos, type DesignDialogProps } from "../useDesignDialogs";
import s from "./photos.module.css";

/** The pattern's photos, each with Remove, and Remove all — to free room in the account (SPEC §15.37). */
export function PhotosDesignDialog(props: DesignDialogProps) {
  const t = useTranslations("home");
  const { list, total, remove } = useDesignPhotos(props);
  const { p, onClose } = props;
  return (
    <Modal
      title={t("photosTitle", { name: p.name })}
      onClose={onClose}
      buttons={[
        ...(list?.length ? [{ label: t("photosRemoveAll", { mb: mb(total) }), danger: true, onClick: async () => { await remove(list.map((x) => x.key)); return false as const; } }] : []),
        { label: t("ok"), primary: true },
      ]}
    >
      <Async data={list} skeleton={<RowsSkeleton rows={3} thumb={56} height={72} />}
        isEmpty={(l) => !l.length} empty={<p className={ui.hint}>{t("photosNone")}</p>}>
        {(list) => (
        <>
          <p className={ui.hint} style={{ marginTop: 0 }}>{t("photosHint")}</p>
          <ul className={s.photoList} data-testid="photos-list">
            {list.map((x) => (
              <li key={x.key}>
                <Preview className={s.photoThumb} src={x.url} fit="cover" loading={!x.url} />
                <span className={s.photoName}>
                  <b>{x.kind === "underlay" ? t("photoUnderlay") : x.name || t("photoWindow")}</b>
                  <span className={ui.hint}>{mb(x.bytes)} MB</span>
                </span>
                <Button size="sm" onClick={() => void remove([x.key])}>{t("photoRemove")}</Button>
              </li>
            ))}
          </ul>
        </>
        )}
      </Async>
    </Modal>
  );
}
