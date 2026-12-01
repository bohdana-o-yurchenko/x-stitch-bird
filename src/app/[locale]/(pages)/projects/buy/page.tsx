import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BuyEntry } from "@/ui/projects/ProjectsEntry";

export async function generateMetadata({ params }: PageProps<"/[locale]/projects/buy">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "projectsPage" });
  return { title: `${t("toBuyAll")} — пташечка`, robots: { index: false } };
}

export default async function BuyRoute({ params }: PageProps<"/[locale]/projects/buy">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <BuyEntry />;
}
