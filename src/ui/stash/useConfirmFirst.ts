"use client";

import { useState } from "react";
import { calm, DUR } from "../kit";

const wait = (ms: number) => new Promise((r) => setTimeout(r, calm() ? 0 : ms));

export interface RowButton {
  busy: boolean;
  /** ✓ shown, the row about to move. */
  done: boolean;
  press: () => void;
}

/**
 * The rows' buttons, frame by frame (tables redesign, O1–O3): busy, then ✓ (`confirm`), then the change — which moves
 * the row. Reduce motion: at once.
 */
export function useConfirmFirst() {
  const [phases, setPhases] = useState<Record<string, "busy" | "done" | undefined>>({});
  return (key: string, act: () => Promise<unknown>, confirm = false): RowButton => {
    const set = (p: "busy" | "done" | undefined) => setPhases((all) => ({ ...all, [key]: p }));
    const run = async () => {
      set("busy");
      await wait(DUR.fast);
      if (confirm) {
        set("done");
        await wait(DUR.fast * 2);
      }
      await act();
      set(undefined);
    };
    return { busy: phases[key] === "busy", done: phases[key] === "done", press: () => void (phases[key] || run()) };
  };
}
