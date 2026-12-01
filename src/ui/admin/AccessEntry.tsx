"use client";

import dynamic from "next/dynamic";

const AccessApp = dynamic(() => import("./AccessApp"), { ssr: false });

/** Plans and features given by hand (`/access`, SPEC §15.68) — admins only. */
export function AccessEntry() {
  return <AccessApp />;
}
