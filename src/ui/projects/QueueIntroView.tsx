"use client";

import { useTranslations } from "next-intl";
import { cx } from "../common/widgets";
import s from "./list.module.css";
import { Button, Card, Icon } from "../kit";

/** How the queue works (SPEC §15.73): three lines with the three marks, *Got it*. */
export function QueueIntroView({ onClose }: { onClose: () => void }) {
  const t = useTranslations("projectsPage");
  return (
    <Card title={t("introTitle")} testId="queue-intro" actions={<Button size="sm" onClick={onClose}>{t("introOk")}</Button>}>
      <ul className={s.introList}>
        <li><span className={s.introMark}><b>1</b></span>{t("introQueue")}</li>
        <li><span className={s.introMark}><Icon name="truck" size="sm" /></span>{t("introComing")}</li>
        <li><span className={s.introMark}><Icon name="unpin" size="sm" /></span>{t("introPinned")}</li>
        <li><span className={cx(s.introMark, s.introWish)} />{t("introWish")}</li>
      </ul>
    </Card>
  );
}
