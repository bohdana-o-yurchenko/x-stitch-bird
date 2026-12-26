"use client";

import { useTranslations } from "next-intl";
import { Check, Icon, iconButtonClass, Menu } from "../kit";
import { ThemeSwitcher } from "../theme/ThemeSwitcher";
import { Glory } from "./Glory";
import s from "./header.module.css";
import { LanguageSwitch } from "./LanguageSwitch";
import { useAppMenu, useToolbarOptions } from "./useAppMenu";

function ToolbarOptions() {
  const t = useTranslations("fileMenu");
  const { hide, set } = useToolbarOptions();
  const row = (k: keyof typeof hide, label: string) => (
    <Check onChange={(v) => set(k, v)} checked={hide[k]}>
      {label}
    </Check>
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
        className={iconButtonClass()} title={title} label={<Icon name="menu" />} reveal={reveal}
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
