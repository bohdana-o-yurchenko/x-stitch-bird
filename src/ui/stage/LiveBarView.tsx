"use client";

import { useTranslations } from "next-intl";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { Button, Spinner } from "../kit";
import s from "./stage.module.css";
import type { LiveBarVM } from "./useLiveBar";

export function LiveBarView({ taking, nudge, takeOver }: Omit<LiveBarVM, "shown">) {
  const t = useTranslations("live");
  return (
    <div key={nudge} className={cx(s.liveBar, nudge > 0 && s.liveNudge)} role="status" aria-live="polite" data-testid="live-bar">
      {taking ? <Spinner size="md" className={s.spinner} /> : <span className={s.liveIcon}><Icon name="pencil" size={18} /></span>}
      <span className={s.liveText}>
        <b>{t(taking ? "takingOverTitle" : "followingTitle")}</b>
        <span>{t(taking ? "takingOver" : "following")}</span>
      </span>
      {!taking && (
        <Button variant="primary" onClick={takeOver} testId="live-edit-here">
          {t("editHere")}
        </Button>
      )}
    </div>
  );
}
