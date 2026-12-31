"use client";

import { useState, type ReactNode } from "react";
import { Button, type IconName } from "../../kit";

/** A playground: the real part, and inputs that change its props (`Playground` draws them). */
export type Knob<T> =
  | { kind: "text"; init: T }
  | { kind: "number"; init: T; min: number; max: number; step: number }
  | { kind: "flag"; init: T }
  | { kind: "choice"; init: T; options: readonly T[] }
  | { kind: "icon"; init: T; optional: boolean };
export type Knobs = Record<string, Knob<string> | Knob<number> | Knob<boolean> | Knob<IconName> | Knob<IconName | "">>;
type Values<K extends Knobs> = { [N in keyof K]: K[N] extends Knob<infer T> ? T : never };

export const text = (init = ""): Knob<string> => ({ kind: "text", init });
export const number = (init: number, { min = 0, max = 100, step = 1 } = {}): Knob<number> => ({ kind: "number", init, min, max, step });
export const flag = (init = false): Knob<boolean> => ({ kind: "flag", init });
/** `all` names every value of the prop's type: one left out, or one that isn't of it, fails typecheck. */
export const choice = <T extends string>(all: Record<T, 1>, init: NoInfer<T>): Knob<T> => ({ kind: "choice", init, options: Object.keys(all) as T[] });
export const icon = (init: IconName): Knob<IconName> => ({ kind: "icon", init, optional: false });
/** An icon the part may also be without: "" (see `some`). */
export const optionalIcon = (init: IconName | "" = ""): Knob<IconName | ""> => ({ kind: "icon", init, optional: true });
/** Fills its place: the box it is shown in. */
export const width = (init: number): Knob<number> => number(init, { min: 160, max: 1100, step: 20 });

/** A knob's value for an optional prop: "" and "none" leave it out. */
export const some = <T extends string>(v: T) => (v === "" || v === "none" ? undefined : (v as Exclude<T, "" | "none">));

export interface Play {
  knobs: Knobs;
  draw: (values: unknown, set: (some: Record<string, unknown>) => void) => ReactNode;
  /** The part's place never gets lower than this: a knob doesn't move the page. */
  height?: number;
  /** The part is fixed to the screen: it stays in its place. */
  contain?: boolean;
}

/** `draw`'s values are typed from the knobs; `set` writes one back, when the part itself changes it. */
export function definePlay<K extends Knobs>(play: Omit<Play, "knobs" | "draw"> & { knobs: K; draw: (values: Values<K>, set: (some: Partial<Values<K>>) => void) => ReactNode }): Play {
  return play as unknown as Play;
}

/** What opens over the page, from a button: it gets the way to close itself. */
export function Opener({ label = "Відкрити", children }: { label?: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>{label}</Button>
      {open && children(() => setOpen(false))}
    </>
  );
}
