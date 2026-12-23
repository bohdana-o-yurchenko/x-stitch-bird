"use client";

import { useEffect, useMemo, useState } from "react";
import { FABRIC_MAKERS, FABRICS, lookHex, type Fabric, type FabricType } from "@/core/fabrics/fabrics";
import { pickedCount, pickFabrics } from "@/core/fabrics/pick";
import { ownFabrics } from "@/editor/fabrics";

/** What picking a fabric sets in the pattern: its count (over 1 or over 2) and, when known, its colour. */
export interface PickedFabric {
  fabric: Fabric;
  count: number;
  hex: string | null;
}

/** Listed at most. */
const SHOWN = 300;

/** The fabric picker's state (SPEC §15.69): the makers' fabrics and your own, searched, by maker and type; `count` is
 * the design's. `pick` hands over what's picked, or says there's nothing yet (false). */
export function useFabricPick({ count, onPick }: { count: number; onPick: (p: PickedFabric) => void }) {
  const [own, setOwn] = useState<Fabric[]>([]);
  const [query, setQuery] = useState("");
  const [maker, setMaker] = useState<string>("");
  const [type, setType] = useState<FabricType | "">("");
  const [picked, setPicked] = useState<Fabric | null>(null);
  const [over, setOver] = useState<1 | 2>(2);
  useEffect(() => {
    void ownFabrics.list().then((list) => list && setOwn(list));
  }, []);
  const all = useMemo(() => [...FABRICS, ...own], [own]);
  const pick = () => {
    if (!picked) return false;
    onPick({ fabric: picked, count: pickedCount(picked, over), hex: lookHex(picked.look) });
  };
  return {
    items: pickFabrics(all, { maker, type, query, count }).slice(0, SHOWN),
    makers: [...new Set([...FABRIC_MAKERS, ...own.map((f) => f.maker)])],
    maker, onMaker: setMaker,
    type, onType: setType,
    query, onQuery: setQuery,
    picked, onPicked: setPicked,
    over, onOver: setOver,
    pick,
  };
}
