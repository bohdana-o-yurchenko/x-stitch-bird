"use client";

import type { ComponentProps } from "react";
import { useReading } from "../hooks/useReading";
import { GroupNav } from "../kit";

/**
 * The names of a list's groups at its left (`ListPage`), which know the one being read (hooks/useReading). `list`: what
 * names the list's state (its groups); null: it isn't in these groups now. `onPick` makes the list ready (its group open, its order back) and says
 * whether there is anything to go to.
 */
export function ListNav({ list, onPick, ...nav }: { list: string | null; onPick: (key: string) => boolean } & Omit<ComponentProps<typeof GroupNav>, "current" | "onPick">) {
  const { current, go } = useReading(list);
  return <GroupNav {...nav} current={current} onPick={(key) => onPick(key) && go(key)} />;
}
