"use client";

import { AppCrash } from "@/ui/app/Crash";

/** One of the app's pages broke. */
export default function AppError({ error }: { error: unknown }) {
  return <AppCrash error={error} />;
}
