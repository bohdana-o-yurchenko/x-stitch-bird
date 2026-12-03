"use client";

import { useTranslations } from "next-intl";
import { menu, PAGES } from "@/core/nav/pages";
import { useRouter } from "@/i18n/navigation";
import type { MenuItem } from "../common/widgets";

const OUT = { signedIn: false, admin: false, roles: null, features: [] };

/**
 * The pages open to everyone, for ☰ signed out: there's no 👤 then, which holds the pages signed in. Both are the pages'
 * list (core/nav), so a page is never in one menu and missing from the other. `before`: the editor saves first.
 */
export function useOpenPages(signedIn: boolean, before?: () => void): MenuItem[] {
  const t = useTranslations("home");
  const router = useRouter();
  if (signedIn) return [];
  return [...menu("tabs", OUT).map((id) => ({ id: `page-${id}`, label: t(id), onClick: () => {
    before?.();
    router.push(PAGES[id].path);
  } })), "-"];
}
