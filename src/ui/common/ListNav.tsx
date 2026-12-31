"use client";

import { useEffect, useEffectEvent, type ComponentProps } from "react";
import { useReading } from "../hooks/useReading";
import { GroupNav } from "../kit";

/**
 * The names of a list's groups at its left (`ListPage`), which know the one being read (hooks/useReading). `list`: what
 * names the list's state (its groups); null: it isn't in these groups now. `onPick` makes the list ready (its group open) and says
 * whether there is anything to go to. `first`: the group the list goes to as the names come.
 */
export function ListNav({ list, first, onPick, ...nav }: { list: string | null; first?: string | null; onPick: (key: string) => boolean } & Omit<ComponentProps<typeof GroupNav>, "current" | "onPick">) {
  const { current, go } = useReading(list);
  const pick = (key: string) => onPick(key) && go(key);
  const arrive = useEffectEvent(() => {
    if (first) pick(first);
  });
  useEffect(() => arrive(), []);
  return <GroupNav {...nav} current={current} onPick={pick} />;
}
