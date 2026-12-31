"use client";

import { useLocale } from "next-intl";
import { signInWay } from "@/core/nav/pages";
import { usePathname, useRouter } from "@/i18n/navigation";

/**
 * What signing in on this page does next: stays, or goes on through /start, which knows the roles — home from a page
 * nobody stays on (help, privacy…) and from one the person's role lacks, back to it otherwise (redesign L18).
 * `returnTo` is the same for Google, which leaves the page and comes back.
 */
export function useAfterSignIn(): { onSignedIn?: () => void; returnTo?: string } {
  const path = usePathname();
  const router = useRouter();
  const locale = useLocale();
  // the address with its question (?new=project): only in the browser, where the dialog opens
  const rest = typeof window === "undefined" ? "" : window.location.search + window.location.hash;
  const way = signInWay(path, rest);
  if (!way) return {};
  // in place of the page that asked to sign in; a page left for home stays behind "back"
  return { onSignedIn: () => (way.back ? router.replace(way.to) : router.push(way.to)), returnTo: `/${locale}${way.to}` };
}
