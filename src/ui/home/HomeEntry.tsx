"use client";

import dynamic from "next/dynamic";

// saved patterns live in IndexedDB and previews are drawn on a canvas: browser only
const HomeApp = dynamic(() => import("./HomeApp"), { ssr: false });

export function HomeEntry() {
  return <HomeApp />;
}
