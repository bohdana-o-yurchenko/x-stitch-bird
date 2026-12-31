"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSession } from "../account/useSession";
import { Icon, iconButtonClass, Menu } from "../kit";
import { useOpenProjectsGuide } from "../guide/useProjectsGuide";
import { useOpenPages } from "../nav/useOpenPages";
import { ThemePick } from "../theme/ThemePick";
import s from "./appMenu.module.css";
import { Glory } from "./Glory";
import { LanguageSwitch } from "./LanguageSwitch";
import { menuLinks } from "./menuLinks";

/**
 * ☰ on every page but the editor (SPEC §15.49): the editor's menu without what is only for the editor — help, the
 * projects' guide, language, theme, the links; signed out, the pages open to everyone first.
 */
export function PagesMenu() {
  const t = useTranslations("fileMenu");
  const h = useTranslations("help");
  const g = useTranslations("guide");
  const router = useRouter();
  const { data } = useSession();
  const openPages = useOpenPages(!!data?.user);
  const guide = useOpenProjectsGuide();
  return (
    <span data-testid="pages-menu">
      <Menu className={iconButtonClass()} title={t("more")} label={<Icon name="menu" />} width={372} items={[
        ...openPages,
        { id: "help", icon: "help", label: h("menu"), onClick: () => router.push("/help") },
        ...(guide ? [{ id: "projects-guide", icon: "book" as const, label: g("projectsTitle"), testId: "menu-projects-guide", onClick: guide }] : []),
        "-",
        { id: "look", node: <div className={s.own}><LanguageSwitch /><ThemePick /></div> },
        "-",
        ...menuLinks(t, (path) => router.push(path)),
        "-",
        { id: "glory", node: <Glory /> },
      ]} />
    </span>
  );
}
