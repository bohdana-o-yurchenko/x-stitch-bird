"use client";

import dynamic from "next/dynamic";

// your own stitches are kept in this browser: browser only
const StitchesApp = dynamic(() => import("./StitchesApp"), { ssr: false });

/** Special stitches (`/stitches`, SPEC §15.62) — for everyone, signed in or not. */
export function StitchesEntry() {
  return <StitchesApp />;
}
