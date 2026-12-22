import { createElement, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Plan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import type { Want } from "@/core/stash/wants";
import { fabricFilters, stashFilters, useHeld } from "./stashFilters";

const thread = (ref: string, o: Record<string, unknown> = {}) => ({ id: `stash:${ref}`, what: "thread", ref, skeins: 1, metres: 0, ...o }) as StashItem;
const piece = (id: string, ref: string, o: Record<string, unknown> = {}) => ({ id, what: "fabric", ref, w: 30, h: 40, ...o }) as StashItem;
const stash = (...items: StashItem[]) => new Map(items.map((i) => [i.id, i]));
const sets = (r: Record<string, Set<string>>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, [...v]]));
const want = (what: string, ref: string) => ({ id: `want:${ref}`, what, ref }) as unknown as Want;

describe("the stash's filters", () => {
  it("nothing read yet: every filter is empty", () => {
    expect(sets(stashFilters("thread", null, null))).toEqual({ in: [], buy: [], coming: [], setAside: [], free: [], usedUp: [] });
    expect(sets(fabricFilters(null, null))).toEqual({ in: [], buy: [], coming: [], setAside: [], free: [] });
  });

  it("colours of the asked kind: in the stash, on the way, set aside, free, to buy, used up", () => {
    const plan = {
      toBuy: { threads: [{ need: { ref: "dmc:310" } }], beads: [], fabrics: [] },
      held: new Map([["dmc:321", { have: 1, booked: 1 }], ["dmc:798", { have: 2, booked: 1 }]]),
      projects: [{ project: { status: "done" }, threads: [{ source: "stash", need: { ref: "dmc:666" } }, { source: "stash", need: { ref: "dmc:1" }, sub: "dmc:2" }, { source: "kit", need: { ref: "dmc:3" } }], beads: [] }],
    } as unknown as Plan;
    const items = stash(thread("dmc:321"), thread("dmc:798", { ordered: { skeins: 1 } }), thread("dmc:310"), { id: "stash:b", what: "bead", ref: "millhill:00123" } as StashItem);
    expect(sets(stashFilters("thread", items, plan, [want("thread", "dmc:5"), want("bead", "millhill:1")]))).toEqual({
      in: ["dmc:321", "dmc:798", "dmc:310"],
      buy: ["dmc:310", "dmc:5"],
      coming: ["dmc:798"],
      setAside: ["dmc:321", "dmc:798"],
      free: ["dmc:798", "dmc:310"],
      usedUp: ["dmc:666", "dmc:2"],
    });
  });

  it("fabric: a piece on order is coming, not in; a piece held by the plan is set aside, else free", () => {
    const plan = { pieces: new Set(["p1"]), toBuy: { fabrics: [{ need: { ref: "fabric:a" } }, { need: {} }] } } as unknown as Plan;
    const items = stash(piece("p1", "fabric:x"), piece("p2", "fabric:y"), piece("p3", "fabric:z", { ordered: true }), thread("dmc:310"));
    expect(sets(fabricFilters(items, plan, [want("fabric", "fabric:w")]))).toEqual({
      in: ["fabric:x", "fabric:y"], buy: ["fabric:a", "fabric:w"], coming: ["fabric:z"], setAside: ["fabric:x"], free: ["fabric:y"],
    });
  });
});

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
