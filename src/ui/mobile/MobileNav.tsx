"use client";

import { useTranslations } from "next-intl";
import { hrefOf, laptopOnly, menu, type PageId } from "@/core/nav/pages";
import { Link, usePathname } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import { useAccountUser } from "../account/useAccountUser";
import { useSession } from "../account/useSession";
import { LanguageSwitch } from "../header/LanguageSwitch";
import { signedInGuess, useVisitor } from "../nav/useVisitor";
import { ThemePick } from "../theme/ThemePick";
import { useMode } from "../account/mode";
import { Button } from "../kit";
import s from "./mobile.module.css";

/** The pages a phone or tablet has, in the drawer. Not the editor, Patterns, Special stitches, reader checks (laptop-only). */
const NAV: readonly PageId[] = ["projects", "threads", "beads", "fabrics", "myStats", "account"];
const LABELS: Partial<Record<PageId, [string, string]>> = {
  projects: ["projectsPage", "title"], threads: ["threadsPage", "title"], beads: ["threadsPage", "titleBeads"],
  fabrics: ["fabricsPage", "title"], myStats: ["projectsPage", "statsTitle"], account: ["accountPage", "account"],
};

/**
 * The drawer's content (mobile plan 3.1): who is signed in, the pages (each a 48 px row, the current one marked), the
 * language, the colours, This device and Help.
 */
export function MobileNav({ onSignIn }: { onSignIn: () => void }) {
  const t = useTranslations("mobile");
  const tAll = useTranslations();
  const locale = useLocale();
  const path = usePathname();
  const { data } = useSession();
  const user = useAccountUser() ? data?.user : null;
  const who = useVisitor(), mode = useMode();
  const open = new Set(menu("tabs", signedInGuess(who, mode), "stitch").concat(menu("account", signedInGuess(who, mode))));
  const pages = NAV.filter((id) => !laptopOnly(id) && (open.has(id) || id === "myStats" || id === "projects" || id === "account"));
  const current = (id: PageId) => path === hrefOf(id) || (id === "projects" && path.startsWith("/projects/") && !path.startsWith("/projects/stats")) || (id === "myStats" && path.startsWith("/projects/stats"));
  return (
    <nav className={s.nav} aria-label={t("pages")} data-testid="mobile-nav">
      <div className={s.navHead}>
        {user ? <p className={s.navUser}>{t("signedInAs", { email: user.email })}</p> : <Button variant="primary" size="lg" onClick={onSignIn} testId="mobile-sign-in">{t("signIn")}</Button>}
      </div>
      <ul className={s.navList}>
        {pages.map((id) => {
          const [ns, key] = LABELS[id]!;
          return (
            <li key={id}>
              <Link href={hrefOf(id)} className={s.navRow} aria-current={current(id) ? "page" : undefined} data-testid={`nav-${id}`}>{tAll(`${ns}.${key}`)}</Link>
            </li>
          );
        })}
      </ul>
      <div className={s.navTools}>
        <LanguageSwitch size="lg" />
        <ThemePick size="lg" />
      </div>
      <ul className={s.navList}>
        <li><Link href="/account#device" className={s.navRow} data-testid="nav-device">{t("thisDevice")}</Link></li>
        <li><a href={`/${locale}/help`} className={s.navRow} data-testid="nav-help">{t("help")}</a></li>
      </ul>
    </nav>
  );
}
