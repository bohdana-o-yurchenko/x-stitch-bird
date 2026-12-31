"use client";

import { BareCrash } from "@/ui/app/Crash";

/** The landing broke, or a page together with its bar. */
export default function LocaleError({ error }: { error: unknown }) {
  return <BareCrash error={error} />;
}
