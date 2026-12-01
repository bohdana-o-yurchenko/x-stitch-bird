"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "../common/Icon";
import { cx, ui } from "../common/widgets";
import s from "./projects.module.css";

const KEY = "stitchwork.queueIntroSeen";

/** How the queue works (SPEC §15.73), once: three lines with the three marks, *Got it*. */
export function QueueIntro() {
  const t = useTranslations("projectsPage");
  const [shown, setShown] = useState(false);
  useEffect(() => {
    try {
      // read once after the first render (the server has no localStorage)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (!localStorage.getItem(KEY)) setShown(true);
    } catch {}
  }, []);
  if (!shown) return null;
  const close = () => {
    setShown(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  };
  return (
    <section className={s.intro} data-testid="queue-intro">
      <h3>{t("introTitle")}</h3>
      <ul>
        <li><span className={s.introNum}>1</span>{t("introQueue")}</li>
        <li><Icon name="truck" size={16} />{t("introComing")}</li>
        <li><Icon name="pin" size={16} />{t("introPinned")}</li>
        <li><span className={cx(s.chip, s.chipWould)}>…</span>{t("introWish")}</li>
      </ul>
      <button type="button" className={cx(ui.btn, ui.sm)} onClick={close}>{t("introOk")}</button>
    </section>
  );
}
