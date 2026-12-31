"use client";

import { useTranslations } from "next-intl";
import { Check, Icon, iconButtonClass, Menu } from "../kit";
import { ThemePick } from "../theme/ThemePick";
import { Glory } from "./Glory";
import s from "./appMenu.module.css";
import { LanguageSwitch } from "./LanguageSwitch";
import { useAppMenu, useToolbarOptions } from "./useAppMenu";

function ToolbarOptions() {
  const t = useTranslations("fileMenu");
  const { hide, set } = useToolbarOptions();
  return (
    <div className={s.toolbar} data-testid="toolbar-options">
      <span>{t("toolbar")}</span>
      <Check onChange={(v) => set("shapes", v)} checked={hide.shapes}>{t("hideShapes")}</Check>
    </div>
  );
}

/** ☰ in the editor: the help, the tip, the guide, What's new; language and theme; which tools to hide; the links. */
export function AppMenu() {
  const { title, items, links, reveal, saveNow, themeChanged } = useAppMenu();
  return (
    <span data-guide="app-menu">
      <Menu
        className={iconButtonClass()} title={title} label={<Icon name="menu" />} reveal={reveal} width={372}
        items={[
          ...items,
          "-",
          { id: "look", node: <div className={s.own}><LanguageSwitch before={saveNow} /><ThemePick onChange={themeChanged} /></div> },
          "-",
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
