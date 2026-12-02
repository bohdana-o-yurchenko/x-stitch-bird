"use client";

import { useTranslations } from "next-intl";
import { EDITOR, Link } from "@/i18n/navigation";
import { AccountMenu, AccountSkeleton } from "../account/AccountButton";
import { useIsAdmin } from "../account/useIsAdmin";
import { useEffect } from "react";
import { homeOf, rememberBoth, setMode, useMode, useRoles, type Mode } from "../account/mode";
import { useRouter } from "@/i18n/navigation";
import { Icon } from "../common/Icon";
import { PagesMenu } from "../header/PagesMenu";
import { SOURCE_URL } from "../common/source";
import { AppBrand } from "../common/AppBrand";
import appBar from "../common/appBar.module.css";
import { cx, ui } from "../common/widgets";
import s from "./home.module.css";

type User = { email: string; name?: string } | null;
/** The main pages, one tab each (Stats and Access for admins only; Account has none). */
export type Section = "patterns" | "projects" | "shopping" | "threads" | "beads" | "fabrics" | "stitches" | "account" | "check" | "stats" | "access";
/** Pages of one mode only (SPEC §15.79); the rest are in both. */
const DESIGN_ONLY: readonly Section[] = ["patterns", "stitches", "check"];
const STITCH_ONLY: readonly Section[] = ["projects", "shopping"];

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
  const mode = useMode();
  const roles = useRoles();
  const both = !!roles?.design && !!roles.stitch;
  const router = useRouter();
  // the account's roles, once known: one — that mode (no switch); both — the switch (kept for the next first paint)
  useEffect(() => {
    if (!roles) return;
    rememberBoth(roles.design && roles.stitch);
    if (!roles.stitch && mode === "stitch") setMode("design");
    if (!roles.design && mode === "design") setMode("stitch");
  }, [roles, mode]);
  // stitching only (SPEC §15.80): the design pages aren't for it — to its projects
  useEffect(() => {
    if (roles && !roles.design && section && DESIGN_ONLY.includes(section)) router.replace(homeOf("stitch"));
    // and designing only, the stitching ones — to its patterns
    if (roles && !roles.stitch && section && STITCH_ONLY.includes(section)) router.replace(homeOf("design"));
  }, [roles, section, router]);
  // a page of the other mode only, reached by a link (a pattern's "Start a project"): with both roles, the bar follows
  useEffect(() => {
    if (!section || !both) return;
    if (STITCH_ONLY.includes(section)) setMode("stitch");
    if (DESIGN_ONLY.includes(section)) setMode("design");
  }, [section, both]);
  const other: Mode = mode === "design" ? "stitch" : "design";
  /**
   * The other mode (SPEC §15.79): the page and the tabs fade out (0.15 s, as the app fades), the mode changes — on a
   * page of the other mode only, to this one's main page — and, once the new page is drawn, they fade back in.
   */
  const switchTo = (m: Mode) => {
    if (m === mode) return;
    const away = !!section && (m === "stitch" ? DESIGN_ONLY : STITCH_ONLY).includes(section);
    const change = () => {
      setMode(m);
      if (away) router.push(homeOf(m));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
    const html = document.documentElement;
    html.dataset.switching = "out";
    setTimeout(() => {
      change();
      const started = Date.now(), target = homeOf(m);
      const back = () => {
        // the new page (when there is one) has come and been drawn: two frames after
        if (away && !location.pathname.endsWith(target) && Date.now() - started < 2000) return void setTimeout(back, 30);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          html.dataset.switching = "in";
          setTimeout(() => {
            if (html.dataset.switching === "in") delete html.dataset.switching;
          }, 220);
        }));
      };
      setTimeout(back, away ? 60 : 0);
    }, 150);
  };
  const toEditor = section === "stitches" ? tStitches("toEditor") : section === "check" ? tCheck("toEditor") : null;
  const tab = (to: Section, label: string, testId?: string) => (
    <Link href={`/${to}`} className={cx(DESIGN_ONLY.includes(to) && s.forDesign, STITCH_ONLY.includes(to) && s.forStitch)} aria-current={section === to ? "page" : undefined} data-testid={testId}>{label}</Link>
  );
  // until the session is known, both are drawn and the guess from last time (accountHint) shows one: nothing moves
  const showTabs = !!user || pending;
  const showToEditor = !user && !!toEditor;
  return (
    <header className={cx(appBar.bar, s.top)} data-testid="pages-bar">
      <AppBrand link={pending || !!user} />
      {showTabs && (
        // design or stitch (SPEC §15.79), with both roles only — part of the name: "пташечка-дизайнерка"; a click rolls
        // the word over to the other. Shown and set from the html's marks: right from the first paint
        <button type="button" className={cx(s.modeWord, pending && s.ifSignedIn)} onClick={() => switchTo(other)} title={t("modeSwitchTo", { role: t(`role_${other}`) })}
          aria-label={`${t(`role_${mode}`)} — ${t("modeSwitchTo", { role: t(`role_${other}`) })}`} data-testid="mode-switch">
          <span className={s.modeJoin} aria-hidden>{t("roleJoin")}</span>
          <span className={s.modeRoll} aria-hidden>
            {/* the shown word's width (each mode's from the html's mark), the two rolling over it */}
            <span className={cx(s.modeSize, s.forDesign)}>{t("role_design")}</span>
            <span className={cx(s.modeSize, s.forStitch)}>{t("role_stitch")}</span>
            <span className={s.modeWords}>
              <span data-testid="mode-design">{t("role_design")}</span>
              <span data-testid="mode-stitch">{t("role_stitch")}</span>
            </span>
          </span>
          <Icon name="swapVertical" size={14} />
        </button>
      )}
      {showTabs && (
        <nav className={cx(s.sections, pending && s.ifSignedIn)} aria-label={t("nav")}>
          {tab("patterns", t("patterns"))}
          {/* with the stitching role (SPEC §15.79); while it isn't known yet, drawn (shown only when stitching): nothing pops in */}
          {(!roles || roles.stitch) && tab("projects", t("projects"), "tab-projects")}
          {tab("threads", t("threads"))}
          {tab("beads", t("beads"))}
          {tab("fabrics", t("fabrics"), "tab-fabrics")}
          {/* what to buy for the open projects, after the stash (SPEC §15.84) */}
          {(!roles || roles.stitch) && tab("shopping", t("shopping"), "tab-shopping")}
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
