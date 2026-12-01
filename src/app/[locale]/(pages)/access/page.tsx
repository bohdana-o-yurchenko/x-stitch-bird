import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AccessEntry } from "@/ui/admin/AccessEntry";

export async function generateMetadata({ params }: PageProps<"/[locale]/access">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "accessPage" });
  return { title: `${t("title")} — пташечка`, robots: { index: false } };
}

export default async function AccessPage({ params }: PageProps<"/[locale]/access">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AccessEntry />;
}
