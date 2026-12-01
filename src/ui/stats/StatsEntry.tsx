"use client";

import dynamic from "next/dynamic";

const StatsApp = dynamic(() => import("./StatsApp"), { ssr: false });

/** Feature usage (`/stats`, SPEC §15.55) — admins only. */
export function StatsEntry() {
  return <StatsApp />;
}
