"use client";

import { useTranslations } from "next-intl";
import { Modal, ui } from "../common/widgets";
import { Button, Card, Preview } from "../kit";
import s from "./liveConflict.module.css";
import type { LiveConflictVM } from "./useLiveConflict";

export function LiveConflictView({ side, mine, other, pics, keepMine, takeTheirs }: LiveConflictVM) {
  const t = useTranslations("live");
  const card = (pic: string | null, title: string, size: string, label: string, onClick: () => void, testId: string) => (
    <Card className={s.choice}>
      <b>{title}</b>
      <Preview src={pic} pixelated style={{ width: side, height: side, background: "var(--stage)" }} />
      <span className={ui.hint}>{size}</span>
      <Button variant="primary" onClick={onClick} testId={testId}>{label}</Button>
    </Card>
  );
  // nothing closes it but a choice
  return (
    <Modal wide title={t("conflictTitle")} onClose={() => {}} locked foot={false} testId="live-conflict">
      <p className={ui.hint}>{t("conflictBody")}</p>
      <div className={s.choices}>
        {card(pics.mine, t("mine"), t("size", { w: mine.w, h: mine.h }), t("keepMine"), keepMine, "live-keep-mine")}
        {card(pics.other, t("theirs"), other ? t("size", { w: other.w, h: other.h }) : "", t("useTheirs"), takeTheirs, "live-use-theirs")}
      </div>
    </Modal>
  );
}
