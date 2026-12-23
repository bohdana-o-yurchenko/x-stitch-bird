"use client";

import { useTranslations } from "next-intl";
import { HelpLink } from "../common/HelpLink";
import { Icon } from "../common/Icon";
import { IconButton, Popover } from "../kit";
import s from "./header.module.css";
import type { ShortcutsInfoVM } from "./useShortcutsInfo";

export function ShortcutsInfoView({ open, groups, button, close, toggle }: ShortcutsInfoVM) {
  const t = useTranslations("shortcuts");
  return (
    <>
      <IconButton
        ref={button}
        kind="tool" label={t("title")} pressed={open}
        aria-expanded={open}
        data-shortcuts
        data-guide="shortcuts"
        testId="shortcuts-button"
        onClick={toggle}
      >
        <Icon name="keyboard" size={18} />
      </IconButton>
      <Popover anchor={button} open={open} onClose={close} label={t("title")} className={s.shortcuts} testId="shortcuts" data={{ "data-shortcuts": true }}>
            <h3>{t("title")}<HelpLink to="draw#shortcuts" /></h3>
            <div className={s.shortcutGroups}>
              {groups.map((g) => (
                <section key={g.title}>
                  <h4>{g.title}</h4>
                  {g.rows.map((r) => (
                    <div key={r.label} className={s.shortcutRow}>
                      <span>{r.label}</span>
                      <span className={s.keys}>{r.keys.map((k) => <kbd key={k}>{k}</kbd>)}</span>
                    </div>
                  ))}
                </section>
              ))}
            </div>
      </Popover>
    </>
  );
}
