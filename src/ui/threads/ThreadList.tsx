"use client";

import type { ReactNode } from "react";
import type { DotKind } from "../kit";
import { ThreadListView, UNKNOWN_SWATCH } from "./ThreadListView";
import type { InventoryView, Item } from "@/core/catalog/inventoryView";
import { useThreadList } from "./useThreadList";

export { UNKNOWN_SWATCH };

/** Colours in one of two views (gallery, compact list): the behaviour is `useThreadList`, the looks `ThreadListView`. */
export function ThreadList<I extends Item<unknown>>({ items, view, picked, onPick, onOpen, onDuplicate, swatchClass, title, tag, stash, dot, head, controls, copy, note }: {
  items: readonly I[];
  view: InventoryView;
  picked?: string | null;
  onPick: (i: I) => void;
  /** A double click: picked and taken at once (a picker). */
  onOpen?: (i: I) => void;
  /** None: no duplicate button (picking only). */
  onDuplicate?: (i: I) => void;
  /** An extra look for an item's swatch (a fabric whose colour isn't known yet). */
  swatchClass?: (i: I) => string | undefined;
  /** The bold name, where it's more than the code (a fabric: its article and colour) — then no brand under it. */
  title?: (i: I) => string;
  /** A word beside the name, where the item has one ("Discontinued"). */
  tag?: (i: I) => string | null;
  /** How much of it is in the stash, in words (none: not there). */
  stash?: (i: I) => string | null;
  /** Its status against the projects (stitching); else the stash mark. */
  dot?: (i: I) => { kind: DotKind; label: string } | null;
  /** A head over the compact list's rows. */
  head?: ReactNode;
  /** What a click on the code copies (default: brand and code). */
  copy?: (i: I) => string;
  /** In the list: the item's stash, with its buttons, beside its name. */
  controls?: (i: I) => ReactNode;
  /** With controls: the stash's note, a line under the name. */
  note?: (i: I) => string;
}) {
  const behaviour = useThreadList({ items, view, withControls: view === "compact" && !!controls, picked, onPick, copy });
  return <ThreadListView items={items} view={view} picked={picked} onPick={onPick} onOpen={onOpen} onDuplicate={onDuplicate} swatchClass={swatchClass} title={title} tag={tag} stash={stash} dot={dot} head={head} controls={controls} note={note} behaviour={behaviour} />;
}
