"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { HomeFooter } from "../home/HomeHeader";
import { HelpLink } from "../common/HelpLink";
import { frame } from "../common/pageFrame";
import s from "./accountPage.module.css";

/** The page's sections, in the side navigation (more to come: preferences, profile…). */
const SECTIONS = ["account"] as const;

/**
 * The account page (SPEC §15.38), like most apps' settings: sections in a navigation on the left, the chosen one on
 * the right. For now one section, Account (`AccountSection`).
 */
export function AccountView({ children }: { children: ReactNode }) {
  const t = useTranslations("accountPage");
  return (
    <div className={frame.page}>
      <div className={s.layout}>
        <nav className={s.nav} aria-label={t("nav")}>
          {SECTIONS.map((id) => (
            <Link key={id} href="/account" className={s.navItem} aria-current="page">{t(id)}</Link>
          ))}
        </nav>
        <main className={s.content} data-testid="account-page">
          <h1 className={s.title}>{t("account")}<HelpLink to="app#plans" /></h1>
          {children}
        </main>
      </div>
      <HomeFooter />
    </div>
  );
}
