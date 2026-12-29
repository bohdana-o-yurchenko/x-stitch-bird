"use client";

import { useTranslations } from "next-intl";
import { Modal } from "../common/widgets";
import { Button, Preview } from "../kit";
import s from "./liveConflict.module.css";
import type { LiveConflictVM } from "./useLiveConflict";

export function LiveConflictView({ mine, other, pics, mineChanged, otherChanged, keepMine, takeTheirs }: LiveConflictVM) {
  const t = useTranslations("live");
  /** When it was changed (not known: left out) and its size. */
  const about = (changed: LiveConflictVM["mineChanged"], size: string) =>
    [changed && t(changed.today ? "changedToday" : "changedOn", { when: changed.when }), size].filter(Boolean).join(", ");
  // one filled button: this window's
  const card = (pic: string | null, title: string, size: string, label: string, onClick: () => void, testId: string, variant?: "primary") => (
    <div className={s.choice}>
      <b>{title}</b>
      <Preview src={pic} pixelated ratio="1" className={s.pic} />
      <span className={s.about}>{size}</span>
      <Button variant={variant} className={s.go} onClick={onClick} testId={testId}>{label}</Button>
    </div>
  );
  // nothing closes it but a choice
  return (
    <Modal wide icon="sync" tone="warn" title={t("conflictTitle")} onClose={() => {}} still testId="live-conflict">
      <p>{t("conflictBody")}</p>
      <div className={s.choices}>
        {card(pics.mine, t("mine"), about(mineChanged, t("size", { w: mine.w, h: mine.h })), t("keepMine"), keepMine, "live-keep-mine", "primary")}
        {card(pics.other, t("theirs"), about(otherChanged, other ? t("size", { w: other.w, h: other.h }) : ""), t("useTheirs"), takeTheirs, "live-use-theirs")}
      </div>
    </Modal>
  );
}
