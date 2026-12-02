"use client";

import { useState } from "react";
import { remembered } from "../threads/useChoice";
import { useTranslations } from "next-intl";
import { Icon } from "../common/Icon";
import { cx, ui } from "../common/widgets";
import { Card } from "./Card";
import s from "./projects.module.css";

const KEY = "stitchwork.queueIntroSeen";

/** How the queue works (SPEC §15.73), once: three lines with the three marks, *Got it*. */
export function QueueIntro() {
  const t = useTranslations("projectsPage");
  // read on the first render (the Projects pages render in the browser only)
  const [shown, setShown] = useState(() => !remembered(KEY));
  if (!shown) return null;
  const close = () => {
    setShown(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  };
  return (
    <Card title={t("introTitle")} testId="queue-intro" actions={<button type="button" className={cx(ui.btn, ui.sm)} onClick={close}>{t("introOk")}</button>}>
      <ul className={s.introList}>
        <li><span className={s.introMark}><b>1</b></span>{t("introQueue")}</li>
        <li><span className={s.introMark}><Icon name="truck" size={15} /></span>{t("introComing")}</li>
        <li><span className={s.introMark}><Icon name="pin" size={14} /></span>{t("introPinned")}</li>
        <li><span className={cx(s.introMark, s.introWish)} />{t("introWish")}</li>
      </ul>
    </Card>
  );
}
