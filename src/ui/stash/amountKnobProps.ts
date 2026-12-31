import type { Amount, AmountKind } from "@/core/stash/amount";
import type { AmountSlide } from "@/core/stash/amountSteps";
import type { Side } from "./slideAim";

/** What moves the amount, and how it is typed: a row's `AmountKnob`. */
export interface AmountKnobProps {
  kind: AmountKind;
  /** The thing's code: many of these stand in a list. */
  what: string;
  amount: Amount;
  /** How much is in a pack, a skein. */
  pack?: number;
  metres?: number;
  /** The colour, and what is written on it: what is slid to. */
  hex?: string;
  ink?: string;
  /** Exactly so much: typed; on touch slid to. */
  onSet: (a: Amount) => void;
  /** One more, one less: a skein (a pack, 5 g), or a small step (1 m, 30 beads). */
  onStep: (by: 1 | -1, small: boolean) => void;
  /** The laptop's columns: more and less of what, and how many. */
  slide: AmountSlide;
  /** Let go on a column's count: so much more, or less. Done once it shows. */
  onSlide: (column: number, at: number, by: 1 | -1) => Promise<unknown>;
  /** Typed with a sign: so much more, or less. */
  onTyped: (by: 1 | -1, a: Amount) => void;
  /** A tap opens the buttons instead of adding one (touch), and whether they are open. */
  onOpen?: () => void;
  open?: boolean;
  /** Typed, read and left by Enter (Shift: back): where the keys go then; else back to the button. */
  onEntered?: (button: HTMLButtonElement, by: 1 | -1) => void;
  /** Typed so that it can't be read: said in the row. */
  onUnread?: (example: string | null) => void;
  /** Held in a state on the parts' page. */
  sample?: { held?: { side?: Side; column: number; at: number; off?: boolean }; lane?: { lane: "whole" | "part"; at: number }; typing?: string };
  testId?: string;
}

/** Held: what the button shows meanwhile, what floats round it, and what the pointer does. */
export interface HeldAmount {
  to: Amount;
  /** The button is lit. */
  lit: boolean;
  /** Something is held: no hint then. */
  held: boolean;
}
