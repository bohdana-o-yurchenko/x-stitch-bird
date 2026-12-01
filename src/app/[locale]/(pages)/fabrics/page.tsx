import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FabricsEntry } from "@/ui/fabrics/FabricsEntry";

export async function generateMetadata({ params }: PageProps<"/[locale]/fabrics">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "fabricsPage" });
  return { title: `${t("title")} — пташечка` };
}

export default async function FabricsPage({ params }: PageProps<"/[locale]/fabrics">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <FabricsEntry />;
}
