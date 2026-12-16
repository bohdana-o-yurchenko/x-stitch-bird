"use client";

import { useEffect, useSyncExternalStore } from "react";
import { room, type RoomNow } from "@/editor/room";

/*
 * What the account holds against its limits (SPEC §15.35, §15.40) for every part that shows it: the storage meter, the
 * account menu, the Account page, a project's file. It's the room as this device knows it (editor/room, quick wins
 * QW5): the last reading of the account kept here, plus what was added here since — so it shows at once on every
 * page, offline too, and never comes in late (B65).
 */

export type { RoomNow };

/** Work it out again and read the account (after a change that fills or frees space); `signedIn`: the session says so. */
export function readUsage(signedIn = false) {
  void room.refresh(signedIn, true);
}

/** The account's room while `signedIn` (read on arrival); null until known, and signed out. */
export function useAccountUsage(signedIn: boolean): RoomNow | null {
  const usage = useSyncExternalStore(room.subscribe, room.get, () => null);
  useEffect(() => {
    if (signedIn) void room.refresh(true);
  }, [signedIn]);
  return signedIn ? usage : null;
}

/** Signed out: the next account starts with nothing known. */
export function forgetUsage() {
  room.forget();
}
