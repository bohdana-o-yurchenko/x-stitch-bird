import { mergeTipState, type TipState } from "../tips/tips";
import { change } from "./change";

/*
 * The tips' state (SPEC §15.60) changes by merging (B68): tips seen, the last day, on or off, uses counted — every
 * device's are kept, whichever saved last. So it never conflicts and nobody is told.
 */
const RELATIVE = { v: "relative", since: "relative", day: "relative", off: "relative", offAt: "relative", shown: "relative", used: "relative" } as const;

export const tipsMerge = change({
  kind: "tips",
  writes: RELATIVE,
  run(item: ({ id: string } & TipState) | null, state: TipState) {
    const { id: _, ...had } = item ?? { id: "tips", ...state };
    void _;
    return { item: { ...mergeTipState(had as TipState, state), id: "tips" } };
  },
});

export const TIPS_CHANGES = { "tips.merge": tipsMerge } as const;
