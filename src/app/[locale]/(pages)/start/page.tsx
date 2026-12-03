import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { StartPage } from "@/ui/nav/StartPage";

export const metadata: Metadata = { robots: { index: false } };

/** Opening the app (docs/backlog/navigation.md): on to where this person's role starts. */
export default async function StartRoute({ params }: PageProps<"/[locale]/start">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <StartPage />;
}
