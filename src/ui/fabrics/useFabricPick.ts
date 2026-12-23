"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { FABRIC_MAKERS, FABRICS, lookHex, type Fabric, type FabricType } from "@/core/fabrics/fabrics";
import { pickedCount, pickFabrics } from "@/core/fabrics/pick";
import { ownFabrics } from "@/editor/fabrics";
import { accountSync } from "@/editor/sync/account";

/** What picking a fabric sets in the pattern: its count (over 1 or over 2) and, when known, its colour. */
export interface PickedFabric {
  fabric: Fabric;
  count: number;
  hex: string | null;
}

/** The fabric picker's state (SPEC §15.69): the makers' fabrics and your own, searched, by maker and type; `count` is
 * the design's. `pick` hands over what's picked, or says there's nothing yet (false). */
export function useFabricPick({ count, onPick }: { count: number; onPick: (p: PickedFabric) => void }) {
  const locale = useLocale();
  // one's own: undefined while they're read
  const [own, setOwn] = useState<Fabric[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [maker, setMaker] = useState<string>("");
  const [type, setType] = useState<FabricType | "">("");
  const [picked, setPicked] = useState<Fabric | null>(null);
  const [over, setOver] = useState<1 | 2>(2);
  const load = useCallback(() =>
    void ownFabrics.list().then((list) => {
      // signed out there are none, and nothing has failed
      if (list || !accountSync.get().user) setOwn(list ?? []);
      else setFailed(true);
    }), []);
  useEffect(load, [load]);
  const all = useMemo(() => [...FABRICS, ...(own ?? [])], [own]);
  const items = useMemo(() => pickFabrics(all, { maker, type, query, count, locale }), [all, maker, type, query, count, locale]);
  const pick = () => {
    if (!picked) return false;
    onPick({ fabric: picked, count: pickedCount(picked, over), hex: lookHex(picked.look) });
  };
  return {
    items,
    failed: failed && !own,
    retry: () => {
      setFailed(false);
      load();
    },
    makers: [...new Set([...FABRIC_MAKERS, ...(own ?? []).map((f) => f.maker)])],
    maker, onMaker: setMaker,
    type, onType: setType,
    query, onQuery: setQuery,
    picked, onPicked: setPicked,
    over, onOver: setOver,
    pick,
  };
}
