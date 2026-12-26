"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { hrefOf, menu, tabRole, TAB_PAGES, type PageId } from "@/core/nav/pages";
import { useRouter } from "@/i18n/navigation";
import { homeOf, rememberBoth, setMode, useMode, useRoles, type Mode } from "../account/mode";
import type { BarPage } from "../common/PageBar";

/** The pages signed out: those open to everyone. */
const OPEN_TABS = menu("tabs", { signedIn: false, admin: false, roles: null, features: [] });
const onlyFor = (id: PageId | null, m: Mode) => !!id && TAB_PAGES.includes(id) && tabRole(id) === m;

/** What the pages' bar shows (SPEC §15.26, §15.79): the pages of the role one is in, and ⇅ to the other one. */
export function usePagesBar({ section, signedIn, pending }: { section: PageId | null; signedIn: boolean; pending: boolean }) {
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
    if (!both) return;
    if (onlyFor(section, "stitch")) setMode("stitch");
    if (onlyFor(section, "design")) setMode("design");
  }, [section, both]);
  const other: Mode = mode === "design" ? "stitch" : "design";
  /**
   * The other mode: the page and the tabs fade out (0.15 s, as the app fades), the mode changes — on a page of the other
   * mode only, to this one's main page — and, once the new page is drawn, they fade back in.
   */
  const onSwitch = () => {
    const away = onlyFor(section, mode);
    const change = () => {
      setMode(other);
      if (away) router.push(homeOf(other));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
    const html = document.documentElement;
    html.dataset.switching = "out";
    setTimeout(() => {
      change();
      const started = Date.now(), target = homeOf(other);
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
  // until the session is known, both rows are drawn and the guess from last time (accountHint) shows one: nothing moves
  const known = signedIn || pending, inMark = pending ? "in" as const : undefined, outMark = pending ? "out" as const : undefined;
  const page = (id: PageId): BarPage => ({ id, href: hrefOf(id), label: t(id), current: section === id });
  const pages: BarPage[] = [
    // a role's tabs while it isn't known yet: drawn (shown only in its mode) — nothing pops in
    ...(known ? TAB_PAGES.filter((id) => !roles || !tabRole(id) || roles[tabRole(id)!]).map((id) => ({ ...page(id), role: tabRole(id) ?? undefined, signed: inMark })) : []),
    ...(!signedIn ? OPEN_TABS.map((id) => ({ ...page(id), signed: outMark })) : []),
  ];
  return {
    pages, link: known,
    role: known ? { now: mode, onSwitch, signed: inMark } : undefined,
    /** Signed out on a page open to everyone: the way to the editor. */
    toEditor: !signedIn && !!section && OPEN_TABS.includes(section),
  };
}
