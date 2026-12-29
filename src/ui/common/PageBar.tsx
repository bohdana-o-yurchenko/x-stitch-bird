"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button, cx, Icon } from "../kit";
import { AppBrand } from "./AppBrand";
import brand from "./brand.module.css";
import s from "./pageBar.module.css";

/** Shown for one role, or for someone who was signed in (or out) here last time: the <html>'s marks decide, from the first paint. */
export interface BarMarks {
  role?: "design" | "stitch";
  signed?: "in" | "out";
}
export const marked = ({ role, signed }: BarMarks) => cx(role === "design" && s.forDesign, role === "stitch" && s.forStitch, signed === "in" && s.ifSignedIn, signed === "out" && s.ifSignedOut);

export interface BarPage extends BarMarks {
  id: string;
  href: string;
  label: string;
  current?: boolean;
}

/**
 * The bar of every page but the editor: the stork and the name, who one is now with ⇅ (someone with both roles; one button), the pages in the middle of
 * the window, at the right what the page is given (the sync sign, ☰, the account). `heading`: the page's name for a screen
 * reader, where the page itself shows none.
 */
export function PageBar({ heading, link, role, pages, children }: {
  heading?: string;
  /** The name leads to the main page, not to the landing one. */
  link: boolean;
  /** Both roles' words, one rolling over the other; `other`: what ⇅ does. */
  role?: BarMarks & { now: "design" | "stitch"; onSwitch: () => void };
  pages: readonly BarPage[];
  children: ReactNode;
}) {
  const t = useTranslations("home");
  const switchTo = t("modeSwitchTo", { role: t(`role_${role?.now === "design" ? "stitch" : "design"}`) });
  return (
    <header className={s.bar} data-testid="pages-bar">
      {heading && <h1 className={s.unseen}>{heading}</h1>}
      <div className={s.start}>
        <AppBrand link={link} tail={role && <span className={cx(s.join, marked(role))} aria-hidden>{t("roleJoin")}</span>} />
        {role && (
          <Button variant="bare" className={cx(s.switch, marked(role))} aria-label={switchTo} title={switchTo} onClick={role.onSwitch} testId="mode-switch">
            <span className={cx(brand.word, s.roll)} aria-hidden>
              {/* the shown word's width (each role's from the html's mark), the two rolling over it */}
              <span className={cx(s.size, s.forDesign)}>{t("role_design")}</span>
              <span className={cx(s.size, s.forStitch)}>{t("role_stitch")}</span>
              <span className={s.words}><em data-testid="mode-design">{t("role_design")}</em><em data-testid="mode-stitch">{t("role_stitch")}</em></span>
            </span>
            <Icon name="swap" />
          </Button>
        )}
      </div>
      <nav className={s.pages} aria-label={t("nav")}>
        {pages.map((p) => <Link key={`${p.signed} ${p.id}`} href={p.href} className={marked(p)} aria-current={p.current ? "page" : undefined} data-testid={`tab-${p.id}`}>{p.label}</Link>)}
      </nav>
      <div className={s.end}>{children}</div>
    </header>
  );
}
