"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { EditorShellSkeleton } from "./layout/EditorShellSkeleton";
import { guessStitchOnly, useStitchOnly } from "./account/mode";
import { useSession } from "./account/useSession";
import { PagesShell } from "./home/PagesShell";
import { NotForYou } from "./nav/PageGuard";
import { useHomePath } from "./nav/useVisitor";

// The editor needs canvas, pointer events and IndexedDB, so it only renders in the browser.
const EditorApp = dynamic(() => import("./EditorApp"), { ssr: false, loading: () => <EditorShellSkeleton /> });

/**
 * The editor — not for an account that only stitches (SPEC §15.80): it's told so plainly, with the way to its projects.
 * While that isn't known yet, this browser's guess decides whether the editor starts or waits a moment. Someone who has
 * just signed in here goes home instead: they asked to sign in, not for this page (redesign L18).
 */
export function EditorEntry() {
  return <Gate />;
}

// decided in the browser only (the role and this browser's guess aren't known on the server): the same loading bar first
const Gate = dynamic(() => Promise.resolve(EditorGate), { ssr: false, loading: () => <EditorShellSkeleton /> });

function EditorGate() {
  const { data, isPending } = useSession();
  const stitchOnly = useStitchOnly();
  const [guess] = useState(guessStitchOnly);
  const signedIn = !!data?.user;
  const [cameOut, setCameOut] = useState(false);
  if (!isPending && !signedIn && !cameOut) setCameOut(true);
  if (signedIn && stitchOnly) return cameOut ? <GoHome /> : <DesignersOnly />;
  if ((isPending || (signedIn && stitchOnly === null)) && guess) return <EditorShellSkeleton />;
  return <EditorApp />;
}

function GoHome() {
  const router = useRouter();
  const home = useHomePath();
  useEffect(() => router.replace(home), [router, home]);
  return <EditorShellSkeleton />;
}

function DesignersOnly() {
  const t = useTranslations("roles");
  return (
    <PagesShell>
      <NotForYou role="design" title={t("editTitle")} body={t("editBody")} />
    </PagesShell>
  );
}
