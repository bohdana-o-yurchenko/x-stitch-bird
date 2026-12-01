"use client";

import dynamic from "next/dynamic";

const FabricsApp = dynamic(() => import("./FabricsApp"), { ssr: false });

/** Fabrics (`/fabrics`, SPEC §15.69): the makers' fabrics and your own. */
export function FabricsEntry() {
  return <FabricsApp />;
}
