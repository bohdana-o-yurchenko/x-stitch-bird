"use client";

import { Crash } from "@/ui/app/Crash";

/** Help, support or privacy broke: under the bar of their layout. */
export default function PagesError({ error }: { error: unknown }) {
  return <Crash error={error} />;
}
