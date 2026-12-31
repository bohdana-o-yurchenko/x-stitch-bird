import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PartsPage } from "@/ui/parts/PartsPage";
import { readView } from "@/ui/parts/view";

// `page.dev.tsx`: a page only in `next dev` and test builds (next.config.ts)
export const metadata: Metadata = { title: "Parts", robots: { index: false } };

export default async function DevParts({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  setRequestLocale((await params).locale);
  return <PartsPage {...readView(await searchParams)} />;
}
