"use client";

import { useTranslations } from "next-intl";
import { EDITOR, Link } from "@/i18n/navigation";
import { AccountMenu, AccountSkeleton } from "../account/AccountButton";
import { useIsAdmin } from "../account/useIsAdmin";
import { useFeature } from "../account/useFeature";
import { PagesMenu } from "../header/PagesMenu";
import { SOURCE_URL } from "../common/source";
import { AppBrand } from "../common/AppBrand";
import appBar from "../common/appBar.module.css";
import { cx, ui } from "../common/widgets";
import s from "./home.module.css";

type User = { email: string; name?: string } | null;
/** The main pages, one tab each (Stats and Access for admins only; Account has none). */
export type Section = "patterns" | "projects" | "threads" | "beads" | "fabrics" | "stitches" | "account" | "check" | "stats" | "access";

/**
 * The main pages' bar (SPEC §15.26): logo, the sections as tabs, ☰ (language, theme, help — SPEC §15.49), account —
 * like the editor's. Signed out (Stitches and Check are for everyone) the logo leads to the landing page and a link
 * to the editor takes the tabs' place.
 */
export function HomeHeader({ section, user, pending, signInOpen, setSignInOpen, beforeSignOut, onSignedOut }: {
  /** The tab shown as current; none on the account page. */
  section: Section | null;
  user: User;
  pending: boolean;
  signInOpen: boolean;
  setSignInOpen: (on: boolean) => void;
  beforeSignOut?: () => Promise<unknown>;
  onSignedOut?: () => void;
}) {
  const t = useTranslations("home");
  const tStitches = useTranslations("stitchesPage");
  const tCheck = useTranslations("readerCheck");
  const admin = useIsAdmin();
  const projects = useFeature("projects");
  const toEditor = section === "stitches" ? tStitches("toEditor") : section === "check" ? tCheck("toEditor") : null;
  const tab = (to: Section, label: string, testId?: string) => (
    <Link href={`/${to}`} aria-current={section === to ? "page" : undefined} data-testid={testId}>{label}</Link>
  );
  // until the session is known, both are drawn and the guess from last time (accountHint) shows one: nothing moves
  const showTabs = !!user || pending;
  const showToEditor = !user && !!toEditor;
  return (
    <header className={cx(appBar.bar, s.top)} data-testid="pages-bar">
      <AppBrand link={pending || !!user} />
      {showTabs && (
        <nav className={cx(s.sections, pending && s.ifSignedIn)} aria-label={t("nav")}>
          {tab("patterns", t("patterns"))}
          {projects !== "none" && tab("projects", t("projects"), "tab-projects")}
          {tab("threads", t("threads"))}
          {tab("beads", t("beads"))}
          {tab("fabrics", t("fabrics"), "tab-fabrics")}
          {tab("stitches", t("stitches"), "tab-stitches")}
          {tab("check", t("check"))}
          {admin && tab("stats", t("stats"), "tab-stats")}
          {admin && tab("access", t("access"), "tab-access")}
        </nav>
      )}
      {showToEditor && <Link href={EDITOR} className={cx(ui.btn, ui.ghost, s.toEditor, pending && s.ifSignedOut)}>{toEditor}</Link>}
      <span className={s.spacer} />
      <PagesMenu />
      {pending
        ? <AccountSkeleton />
        : <AccountMenu user={user} signInOpen={signInOpen} setSignInOpen={setSignInOpen} beforeSignOut={beforeSignOut} onSignedOut={onSignedOut} />}
    </header>
  );
}

/** The main pages' footer: free software, its source, privacy. */
export function HomeFooter() {
  const t = useTranslations("home");
  return (
    <footer className={s.footer}>
      <span>{t("freeSoftware")}</span>
      <a href={SOURCE_URL} target="_blank" rel="noopener">{t("source")}</a>
      <Link href="/privacy">{t("privacy")}</Link>
    </footer>
  );
}
