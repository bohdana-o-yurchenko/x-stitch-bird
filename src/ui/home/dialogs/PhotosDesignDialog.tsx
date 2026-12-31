"use client";

import { useTranslations } from "next-intl";
import { mb } from "@/core/text/bytes";
import { Async } from "../../common/Async";
import { Modal, ui } from "../../common/widgets";
import { Button, Placeholder, Preview, Waiting } from "../../kit";
import { useDesignPhotos, type DesignDialogProps } from "../useDesignDialogs";
import s from "./photos.module.css";

/** The pattern's photos, each with Remove, and Remove all — to free room in the account (SPEC §15.37). */
export function PhotosDesignDialog(props: DesignDialogProps) {
  const t = useTranslations("home");
  const { list, total, remove } = useDesignPhotos(props);
  const { p, onClose } = props;
  return (
    <Modal
      icon="image" title={t("photosTitle", { name: p.name })}
      onClose={onClose}
      buttons={[
        ...(list?.length ? [{ label: t("photosRemoveAll", { mb: mb(total) }), onClick: async () => { await remove(list.map((x) => x.key)); return false as const; } }] : []),
        { label: t("ok"), primary: true },
      ]}
    >
      <Async data={list} waiting={<Waiting height={216} />}
        isEmpty={(l) => !l.length} empty={<Placeholder size="sm" title={t("photosNone")} testId="photos-none" />}>
        {(list) => (
        <>
          <p className={ui.hint} style={{ marginTop: 0 }}>{t("photosHint")}</p>
          <ul className={s.photoList} data-testid="photos-list">
            {list.map((x) => (
              <li key={x.key}>
                <Preview className={s.photoThumb} src={x.url} fit="cover" loading={!x.url} />
                <span className={s.photoName}>
                  <b>{x.kind === "underlay" ? t("photoUnderlay") : x.name || t("photoWindow")}</b>
                  <span className={ui.hint}>{t("photoSize", { mb: mb(x.bytes) })}</span>
                </span>
                <Button icon="trash" onClick={() => void remove([x.key])}>{t("photoRemove")}</Button>
              </li>
            ))}
          </ul>
        </>
        )}
      </Async>
    </Modal>
  );
}
