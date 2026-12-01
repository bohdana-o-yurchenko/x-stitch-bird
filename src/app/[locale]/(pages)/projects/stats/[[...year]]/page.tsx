import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { StatsEntry } from "@/ui/projects/ProjectsEntry";

export async function generateMetadata({ params }: PageProps<"/[locale]/projects/stats/[[...year]]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "projectsPage" });
  return { title: `${t("statsTitle")} — пташечка`, robots: { index: false } };
}

export default async function StatsRoute({ params }: PageProps<"/[locale]/projects/stats/[[...year]]">) {
  const { locale, year } = await params;
  setRequestLocale(locale);
  return <StatsEntry year={year?.[0] ?? null} />;
}
