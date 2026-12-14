"use client";

import { useEffect, useState } from "react";
import { fileKind, type FileKind } from "@/platform/fileKind";
import { take } from "@/platform/inbox";

/** One shared file, and what it is. */
export interface Received {
  file: File;
  kind: FileKind;
}

/** What each entry gave when it was taken: an entry is taken once, so a second ask (a remount) shares the first's answer. */
const taken = new Map<string, Promise<Received[]>>();

function takeOnce(id: string): Promise<Received[]> {
  let p = taken.get(id);
  if (!p) {
    p = take(id).then((files) => Promise.all(files.map(async (file) => ({ file, kind: await fileKind(file).catch(() => "unknown" as const) }))));
    taken.set(id, p);
  }
  return p;
}

/**
 * The files shared to the app (mobile plan 3.5), taken from the inbox — told apart by their bytes. `null` while they are
 * read; an empty list when nothing arrived (no id, taken already, too old).
 */
export function useReceived(id: string | null): Received[] | null {
  const [got, setGot] = useState<{ id: string | null; list: Received[] } | null>(null);
  useEffect(() => {
    let live = true;
    void (id ? takeOnce(id) : Promise.resolve([])).catch(() => []).then((list) => live && setGot({ id, list }));
    return () => {
      live = false;
    };
  }, [id]);
  return got && got.id === id ? got.list : null;
}
