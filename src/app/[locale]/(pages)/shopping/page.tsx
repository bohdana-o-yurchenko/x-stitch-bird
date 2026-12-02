import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BuyEntry } from "@/ui/projects/ProjectsEntry";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return { title: `${t("shopping")} — пташечка`, robots: { index: false } };
}

/** Shopping (SPEC §15.84): what to buy for the open projects, after the stash — a page of its own. */
export default async function ShoppingRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <BuyEntry />;
}
