"use client";

import { useTranslations } from "next-intl";
import { hrefOf, menu, onlyRole, TAB_PAGES, type PageId } from "@/core/nav/pages";
import { Link } from "@/i18n/navigation";
import { stashStore } from "@/editor/stash";
import { AccountMenu, AccountSkeleton } from "../account/AccountButton";
import { SyncStatus } from "../common/SyncStatus";
import { useEffect, useSyncExternalStore } from "react";
import { homeOf, rememberBoth, setMode, useMode, useRoles, type Mode } from "../account/mode";
import { useRouter } from "@/i18n/navigation";
import { Icon } from "../common/Icon";
import { EditorLink } from "../nav/EditorLink";
import { PagesMenu } from "../header/PagesMenu";
import { StorageMeter } from "../common/StorageMeter";
import { SOURCE_URL } from "../common/source";
import { AppBrand } from "../common/AppBrand";
import appBar from "../common/appBar.module.css";
import { cx } from "../common/widgets";
import s from "./home.module.css";

type User = { email: string; name?: string } | null;
/** A main page (core/nav). */
export type Section = PageId;
/** Pages of one mode only (SPEC §15.79); the rest are in both. */
const DESIGN_ONLY: readonly Section[] = TAB_PAGES.filter((id) => onlyRole(id) === "design");
const STITCH_ONLY: readonly Section[] = TAB_PAGES.filter((id) => onlyRole(id) === "stitch");
/** The tabs signed out: the pages open to everyone. */
const OPEN_TABS = menu("tabs", { signedIn: false, admin: false, roles: null, features: [] });

/**
 * The main pages' bar (SPEC §15.26): logo, the sections as tabs, ☰ (language, theme, help — SPEC §15.49), account —
 * like the editor's. Signed out the logo leads to the landing page, and the tabs are the pages open to everyone.
 */
export function HomeHeader({ section, user, pending, signInOpen, setSignInOpen, beforeSignOut, onSignedOut, onSignedIn, returnTo }: {
  /** The tab shown as current; none on the account page. */
  section: Section | null;
  user: User;
  pending: boolean;
  signInOpen: boolean;
  setSignInOpen: (on: boolean) => void;
  beforeSignOut?: () => Promise<unknown>;
  onSignedOut?: () => void;
  onSignedIn?: () => void;
  /** Where signing in with Google leads back to; none: here. */
  returnTo?: string;
}) {
  const t = useTranslations("home");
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
  const tab = (to: Section, everyone = false) => (
    <Link key={to} href={hrefOf(to)} className={cx(!everyone && DESIGN_ONLY.includes(to) && s.forDesign, !everyone && STITCH_ONLY.includes(to) && s.forStitch)} aria-current={section === to ? "page" : undefined} data-testid={`tab-${to}`}>{t(to)}{to === "shopping" && <OpenOrders />}</Link>
  );
  // until the session is known, both are drawn and the guess from last time (accountHint) shows one: nothing moves
  const showTabs = !!user || pending;
  const showToEditor = !user && !!section && OPEN_TABS.includes(section);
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
          {/* a role's tabs while it isn't known yet: drawn (shown only in its mode) — nothing pops in */}
          {TAB_PAGES.filter((id) => !roles || !onlyRole(id) || roles[onlyRole(id)!]).map((id) => tab(id))}
        </nav>
      )}
      {!user && (
        <nav className={cx(s.sections, pending && s.ifSignedOut)} aria-label={t("nav")}>{OPEN_TABS.map((id) => tab(id, true))}</nav>
      )}
      {showToEditor && <EditorLink className={cx(pending && s.ifSignedOut)} />}
      <span className={s.spacer} />
      <SyncStatus />
      {(!!user || pending) && <StorageMeter signedIn={!!user} className={cx(s.barStorage, pending && s.ifSignedIn)} />}
      <PagesMenu />
      {pending
        ? <AccountSkeleton />
        : <AccountMenu user={user} signInOpen={signInOpen} setSignInOpen={setSignInOpen} beforeSignOut={beforeSignOut} onSignedOut={onSignedOut} onSignedIn={onSignedIn} returnTo={returnTo} />}
    </header>
  );
}

/** The main pages' footer: free software, its source, support, privacy. */
export function HomeFooter() {
  const t = useTranslations("home");
  const menu = useTranslations("fileMenu");
  return (
    <footer className={s.footer}>
      <span>{t("freeSoftware")}</span>
      <a href={SOURCE_URL} target="_blank" rel="noopener">{t("source")}</a>
      <Link href="/support">{menu("support")}</Link>
      <Link href="/privacy">{t("privacy")}</Link>
    </footer>
  );
}

/** On the Shopping tab: how many orders are on their way (BACKLOG B61) — from the stash this page has read. */
function OpenOrders() {
  const items = useSyncExternalStore(stashStore.subscribe, () => stashStore.get().items, () => null);
  const n = items ? [...items.values()].filter((i) => i.ordered).length : 0;
  return n ? <span className={s.tabCount} data-testid="open-orders">{n}</span> : null;
}
