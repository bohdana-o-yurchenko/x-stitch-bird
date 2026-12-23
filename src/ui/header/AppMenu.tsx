"use client";

import { useTranslations } from "next-intl";
import { Icon } from "../common/Icon";
import { Checkbox, iconButtonClass, Menu } from "../kit";
import { ThemeSwitcher } from "../theme/ThemeSwitcher";
import { Glory } from "./Glory";
import s from "./header.module.css";
import { LanguageSwitch } from "./LanguageSwitch";
import { useAppMenu, useToolbarOptions } from "./useAppMenu";

function ToolbarOptions() {
  const t = useTranslations("fileMenu");
  const { hide, set } = useToolbarOptions();
  const row = (k: keyof typeof hide, label: string) => (
    <Checkbox onChange={(v) => set(k, v)} checked={hide[k]} className={s.optionRow}>
      {label}
    </Checkbox>
  );
  return (
    <div className={s.options} data-testid="toolbar-options">
      <span>{t("toolbar")}</span>
      {row("shapes", t("hideShapes"))}
    </div>
  );
}

export function AppMenu() {
  const { title, items, links, reveal, saveNow, themeChanged } = useAppMenu();
  return (
    <span data-guide="app-menu">
      <Menu
        className={iconButtonClass({ kind: "tool" })} title={title} label={<Icon name="menu" size={18} />} reveal={reveal}
        items={[
          ...items,
          "-",
          { id: "language", node: <LanguageSwitch before={saveNow} /> },
          { id: "theme", node: <ThemeSwitcher onChange={themeChanged} /> },
          { id: "toolbar", node: <ToolbarOptions /> },
          "-",
          ...links,
          "-",
          { id: "glory", node: <Glory /> },
        ]}
      />
    </span>
  );
}
