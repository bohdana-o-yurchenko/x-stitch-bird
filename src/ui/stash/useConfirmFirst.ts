"use client";

import { useState } from "react";
import { calm } from "../kit";

/** How long the row says what was pressed before it goes, ms: ✓ is drawn by then. */
const SAID_MS = 280;
const said = () => new Promise((r) => setTimeout(r, calm() ? 0 : SAID_MS));

export interface RowButton {
  /** Pressed: the row says so ("✓ Bought"), and is about to go. */
  done: boolean;
  press: () => void;
}

/**
 * The buttons of rows that go when they are pressed (Bought, Already ordered, Received): the row answers at the press, in its place, then the
 * change is made — which moves it. Not saved: the button is back. Reduce motion: at once.
 */
export function useConfirmFirst() {
  const [pressed, setPressed] = useState<Record<string, true | undefined>>({});
  return (key: string, act: () => unknown): RowButton => {
    const run = async () => {
      setPressed((all) => ({ ...all, [key]: true }));
      await said();
      try {
        await act();
      } finally {
        setPressed((all) => ({ ...all, [key]: undefined }));
      }
    };
    return { done: !!pressed[key], press: () => void (pressed[key] || run()) };
  };
}
