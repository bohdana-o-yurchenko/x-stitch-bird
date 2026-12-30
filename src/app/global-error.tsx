"use client";

import { GlobalCrash } from "@/ui/app/GlobalCrash";
import "./globals.css";

/** The layout itself broke: a document of its own. */
export default function GlobalError({ error }: { error: unknown }) {
  return <GlobalCrash error={error} />;
}
