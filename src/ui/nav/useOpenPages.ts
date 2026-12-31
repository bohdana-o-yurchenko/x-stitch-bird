"use client";

import { useTranslations } from "next-intl";
import { hrefOf, menu } from "@/core/nav/pages";
import { useRouter } from "@/i18n/navigation";
import type { MenuItem } from "../kit";
import { PAGE_ICONS } from "./pageIcons";

const OUT = { signedIn: false, admin: false, roles: null, features: [] };

/**
 * The pages open to everyone, for ☰ signed out: there's no 👤 then, which holds the pages signed in. Both are the pages'
 * list (core/nav), so a page is never in one menu and missing from the other. `before`: the editor saves first.
 */
export function useOpenPages(signedIn: boolean, before?: () => void): MenuItem[] {
  const t = useTranslations("home");
  const router = useRouter();
  if (signedIn) return [];
  return [...menu("tabs", OUT).map((id) => ({ id: `page-${id}`, icon: PAGE_ICONS[id], label: t(id), onClick: () => {
    before?.();
    router.push(hrefOf(id));
  } })), "-"];
}
