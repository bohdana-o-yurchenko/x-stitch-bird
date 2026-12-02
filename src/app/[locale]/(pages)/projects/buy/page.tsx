import { redirect } from "next/navigation";

/** The shopping list moved to a page of its own (SPEC §15.84): /shopping. */
export default async function BuyRoute({ params }: PageProps<"/[locale]/projects/buy">) {
  const { locale } = await params;
  redirect(`/${locale}/shopping`);
}
