"use client";

import { useEffect, useMemo, useState } from "react";
import { canonicalFabricId, type Fabric } from "@/core/fabrics/fabrics";
import { ownFabrics } from "@/editor/fabrics";
import { createLibrary } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { useSignedInOnly } from "../account/useSignedInOnly";

/** One's own fabrics, the designs set to each fabric, and who is signed in. They are read by `useLoadOwnFabrics`. */
export function useOwnFabrics() {
  const lib = useMemo(() => createLibrary(), []);
  const { session, isPending, allowed } = useSignedInOnly();
  const u = session?.user;
  const [own, setOwn] = useState<Fabric[] | null>(() => ownFabrics.peek() ?? null);
  const [failed, setFailed] = useState(false);
  /** Which designs are set to each fabric (In my designs); null: not read yet. */
  const [uses, setUses] = useState<Map<string, PatternSummary[]> | null>(() => lib.peekFabricUses() ?? null);
  const loadOwn = () => {
    void ownFabrics.list().then((list) => (list ? setOwn(list) : setFailed(true)));
  };
  // a design names its fabric by the id it had then: an old maker's name is read as today's
  const usedIds = useMemo(() => {
    if (!uses) return null;
    const by = new Map<string, PatternSummary[]>();
    for (const [id, list] of uses) {
      const now = canonicalFabricId(id);
      by.set(now, [...(by.get(now) ?? []), ...list]);
    }
    return by;
  }, [uses]);
  /** A design by its id, among those set to a fabric (a project's picture on the fabric's panel). */
  const patternOf = (id: string) => {
    for (const list of usedIds?.values() ?? []) for (const p of list) if (p.id === id) return p;
    return undefined;
  };

  return { lib, session, isPending, allowed, u, own, setOwn, failed, setFailed, loadOwn, setUses, usedIds, patternOf };
}

/** Reads them once the session is known. Called after the page's stash hooks, as `useLoadOwnColours` is. */
export function useLoadOwnFabrics({ lib, isPending, u, loadOwn, setUses }: Pick<ReturnType<typeof useOwnFabrics>, "lib" | "isPending" | "u" | "loadOwn" | "setUses">) {
  useEffect(() => {
    if (isPending) return;
    lib.setSignedIn(!!u);
    if (!u) return;
    loadOwn();
    void lib.fabricUses().then(setUses);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lib, isPending, u?.id]);
}
