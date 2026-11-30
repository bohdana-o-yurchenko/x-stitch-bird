import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { StitchesEntry } from "@/ui/stitches/StitchesEntry";

export async function generateMetadata({ params }: PageProps<"/[locale]/stitches">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "stitchesPage" });
  return { title: `${t("title")} — пташечка` };
}

export default async function StitchesPage({ params }: PageProps<"/[locale]/stitches">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <StitchesEntry />;
}
