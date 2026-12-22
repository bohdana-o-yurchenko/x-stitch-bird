import { createElement, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useHeld } from "./useHeld";

/** What `useHeld` answers as its arguments change, within one component. */
function held(steps: [string | null, string[] | null][]) {
  const seen: string[][] = [];
  function Probe() {
    const [i, setI] = useState(0);
    const [on, now] = steps[i]!;
    const ids = useHeld(on, now && new Set(now));
    seen[i] = [...ids];
    if (i < steps.length - 1) setI(i + 1);
    return null;
  }
  renderToString(createElement(Probe));
  return seen;
}

describe("useHeld", () => {
  it("with no filter on, holds nothing", () => expect(held([[null, ["a"]]])).toEqual([[]]));

  it("keeps what left the filter, adds what came, and forgets when the filter changes", () => {
    expect(held([["buy", ["a", "b"]], ["buy", ["b", "c"]], ["buy", null], ["coming", ["d"]], [null, ["d"]]])).toEqual([["a", "b"], ["a", "b", "c"], ["a", "b", "c"], ["d"], []]);
  });
});
