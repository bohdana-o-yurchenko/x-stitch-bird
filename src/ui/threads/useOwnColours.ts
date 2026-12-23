"use client";

import { useEffect, useMemo, useState } from "react";
import type { CustomColor } from "@/core/pattern/types";
import { createLibrary } from "@/editor/library";
import { useSignedInOnly } from "../account/useSignedInOnly";

/** One's own floss and beads, and who is signed in. They are read by `useLoadOwnColours`. */
export function useOwnColours(kind: "thread" | "bead") {
  const lib = useMemo(() => createLibrary(), []);
  const { session, isPending, allowed } = useSignedInOnly();
  const u = session?.user;
  // what this tab read last: the page is drawn with it at once (read again quietly below)
  const [threads, setThreads] = useState<CustomColor[] | null>(() => lib.peekThreads() ?? null);
  const [failed, setFailed] = useState(false);
  const loadOwn = () => {
    void lib.threads().then((list) => (list ? setThreads(list) : setFailed(true)));
  };
  const mine = useMemo(() => (threads ?? []).filter((c) => c.kind === kind), [threads, kind]);

  return { lib, session, isPending, allowed, u, threads, setThreads, failed, setFailed, loadOwn, mine };
}

/**
 * Reads them once the session is known. Called after the page's stash hooks (`useColourStock`): effects run in order,
 * and theirs open the account's records — read before that, one's own colours could come back as failed.
 */
export function useLoadOwnColours({ lib, isPending, u, loadOwn }: Pick<ReturnType<typeof useOwnColours>, "lib" | "isPending" | "u" | "loadOwn">) {
  useEffect(() => {
    if (isPending) return;
    lib.setSignedIn(!!u);
    if (!u) return;
    loadOwn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lib, isPending, u?.id]);
}
