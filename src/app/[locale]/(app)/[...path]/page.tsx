import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppRoot } from "@/ui/app/AppRoot";
import { APP_PATHS, appPageAt, NOT_INDEXED, TITLES, titleOf } from "@/ui/app/titles";

/** Every page of the app without an id, drawn ahead; a project's (with its id) on its first visit. */
export function generateStaticParams() {
  return APP_PATHS.map((p) => ({ path: p.split("/").filter(Boolean) }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/[...path]">): Promise<Metadata> {
  const { locale, path } = await params;
  const at = appPageAt(path), key = at && TITLES[at];
  if (!key) return at ? { robots: NOT_INDEXED.includes(at) ? { index: false } : undefined } : {};
  const t = await getTranslations({ locale });
  return { title: titleOf(t(key as never)), ...(NOT_INDEXED.includes(at) ? { robots: { index: false } } : {}) };
}

/**
 * The app (B68 §14): every page of it is this one document — the page itself is chosen in the browser, from the
 * address (ui/app/AppRoot). Only the title differs from one address to another.
 */
export default async function AppPage({ params }: PageProps<"/[locale]/[...path]">) {
  const { locale, path } = await params;
  setRequestLocale(locale);
  // the shopping list moved to a page of its own (SPEC §15.84)
  if (path.join("/") === "projects/buy") redirect(`/${locale}/shopping`);
  if (!appPageAt(path)) notFound();
  return <AppRoot />;
}
