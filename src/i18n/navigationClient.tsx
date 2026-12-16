"use client";

import { createContext, forwardRef, useContext, useMemo, type ComponentProps } from "react";
import { useLocale } from "next-intl";
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

const intl = createNavigation(routing);

export const usePathname = intl.usePathname;

/**
 * Set by the app's root (ui/app/AppRoot) to which addresses are its pages: they are drawn there, in the browser — going
 * to one asks the server nothing. Unset: a page of the server's own (the landing, help).
 */
const InAppContext = createContext<((path: string) => boolean) | null>(null);
export const InApp = InAppContext;

type IntlRouter = ReturnType<typeof intl.useRouter>;
type Options = Parameters<IntlRouter["push"]>[1];
type Href = Parameters<IntlRouter["push"]>[0] & ({ hash?: string } | string);

/** The address without its language: "/editor?open=x". */
function addressOf(href: Href): string {
  if (typeof href === "string") return href;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(href.query ?? {})) for (const x of Array.isArray(v) ? v : [v]) if (x !== undefined && x !== null) q.append(k, String(x));
  const query = q.toString();
  return `${href.pathname}${query ? `?${query}` : ""}${href.hash ? `#${href.hash.replace(/^#/, "")}` : ""}`;
}

/** Where `href` leads stays in this document: from a page of the app to another one, in the same language. */
function stays(here: ((path: string) => boolean) | null, href: Href, locale?: string, current?: string): boolean {
  return !!here && (!locale || locale === current) && addressOf(href).startsWith("/") && here(addressOf(href));
}

/** To another page of the app, in the browser only (Next follows the address: `usePathname` changes with it). */
function go(how: "push" | "replace", locale: string, href: Href) {
  window.history[how === "push" ? "pushState" : "replaceState"](null, "", `/${locale}${addressOf(href)}`);
}

/** next-intl's router; within the app, its pages are gone to in the browser. */
export function useRouter(): IntlRouter {
  const r = intl.useRouter();
  const locale = useLocale();
  const here = useContext(InAppContext);
  return useMemo(() => {
    const to = (how: "push" | "replace") => (href: Href, o?: Options) => {
      if (stays(here, href, (o as { locale?: string } | undefined)?.locale, locale)) return go(how, locale, href);
      r[how](href as never, o);
    };
    return { ...r, push: to("push"), replace: to("replace") };
  }, [r, locale, here]);
}

type LinkProps = ComponentProps<typeof intl.Link>;

/** next-intl's link; within the app, to its pages: in the browser, nothing asked ahead of the server either. */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ onNavigate, ...props }, ref) {
  const locale = useLocale();
  const here = useContext(InAppContext);
  if (!stays(here, props.href as Href, props.locale, locale)) return <intl.Link ref={ref} onNavigate={onNavigate} {...props} />;
  return (
    <intl.Link
      ref={ref}
      prefetch={false}
      {...props}
      onNavigate={(e) => {
        onNavigate?.(e);
        e.preventDefault();
        go(props.replace ? "replace" : "push", locale, props.href as Href);
      }}
    />
  );
});
