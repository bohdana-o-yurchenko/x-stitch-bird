"use client";

import { useTranslations } from "next-intl";
import { HelpLink } from "../common/HelpLink";
import { Icon } from "../common/Icon";
import { KeyIcon } from "../common/KeyIcon";
import { sideStyles } from "../common/sideStyles";
import { cx } from "../common/widgets";
import { Button } from "../kit";
import s from "./side.module.css";
import type { CurrentToolVM } from "./useCurrentTool";

export function CurrentToolView({ icon, name, shortcut, hold, notes, usesEntry, slot, entry, edit }: CurrentToolVM) {
  const t = useTranslations("current");
  return (
    <section className={s.current} aria-label={t("title")} data-testid="current-tool">
      <div className={s.currentHead}>
        <span>{t("title")}</span>
        <HelpLink to="draw#pencil" />
      </div>
      <div className={s.currentRow}>
        <span className={cx(s.toolBadge, hold && s.held)}><Icon name={icon} size={20} /></span>
        <div className={sideStyles.text}>
          <div className={sideStyles.title} data-testid="current-tool-name">
            {name}
            {!hold && shortcut && <kbd className={s.kbd}>{shortcut}</kbd>}
          </div>
          <div className={sideStyles.sub}>{notes.join(" · ") || " "}</div>
        </div>
      </div>
      <div className={cx(s.currentRow, !usesEntry && s.dim)}>
        {slot ? <KeyIcon slot={slot} size={34} /> : <span className={s.toolBadge} style={{ background: "var(--line)" }} />}
        <div className={sideStyles.text}>
          <div className={sideStyles.title}>{entry ? entry.title : t("noEntry")}</div>
          <div className={sideStyles.sub}>{entry ? entry.sub : t("noEntryHint")}</div>
        </div>
        {edit && <Button size="sm" onClick={edit}>{t("edit")}</Button>}
      </div>
    </section>
  );
}
