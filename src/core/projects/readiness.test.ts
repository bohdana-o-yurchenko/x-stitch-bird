import { describe, expect, it } from "vitest";
import type { ProjectPlan } from "./plan";
import { lineState, needsDot, readiness } from "./readiness";

const line = (o: object) => ({ want: 10, would: false, short: 0, fromStash: 0, coming: 0, pinned: 0, ...o });

describe("a project's readiness", () => {
  it("a colour's parts", () => {
    expect(lineState(line({ want: 0 }))).toEqual([]);
    expect(lineState(line({ fromStash: 4, coming: 2, short: 4 })).map((p) => `${p.dot}:${p.is}:${p.n}`)).toEqual(["ok:stash:4", "way:coming:2", "miss:short:4"]);
    expect(lineState(line({ would: true }))).toEqual([{ dot: "free", is: "wouldHave", n: 0 }]);
    expect(lineState(line({ would: true, short: 3 }))).toEqual([{ dot: "free", is: "wouldLack", n: 3 }]);
  });
  it("counts floss, beads and fabric together", () => {
    const p = (fabric: object | null, state?: string) => ({ project: { fabric: { state } }, threads: [line({ fromStash: 10 }), line({ coming: 10 })], beads: [line({ short: 1, coming: 9 })], fabric, extras: [] }) as unknown as ProjectPlan;
    expect(readiness(p(null))).toEqual({ ready: 1, coming: 1, short: 1, total: 3 });
    expect(readiness(p({ short: false, source: "kit", piece: null }))).toMatchObject({ ready: 2, total: 4 });
    expect(readiness(p({ short: false, source: "stash", piece: { ordered: true } }))).toMatchObject({ coming: 2 });
    expect(readiness(p({ short: true, source: "own", piece: null }, "ordered"))).toMatchObject({ coming: 2, short: 1 });
    expect(readiness(p({ short: true, source: "stash", piece: null }))).toMatchObject({ short: 2 });
  });
  it("counts what to get with them: got is ready, ordered on its way, the rest short; a base of its own only once", () => {
    const extra = (state: string, kind = "item") => ({ kind, id: `${kind}${state}`, text: "frame", state });
    const p = (extras: object[], fabric: object | null = null, state?: string) => ({ project: { fabric: { state } }, threads: [line({ fromStash: 10 })], beads: [], fabric, extras }) as unknown as ProjectPlan;
    expect(readiness(p([extra("get"), extra("ordered"), extra("got")]))).toEqual({ ready: 2, coming: 1, short: 1, total: 4 });
    // the base is the fabric's row: not counted again as a thing to get
    expect(readiness(p([extra("ordered", "base"), extra("get")], { short: true, source: "own", piece: null }, "ordered"))).toEqual({ ready: 1, coming: 1, short: 1, total: 3 });
  });
  it("the card's dot", () => {
    expect(needsDot(false, 0)).toEqual({ kind: "ok", count: 0 });
    expect(needsDot(false, 2)).toEqual({ kind: "miss", count: 2 });
    expect(needsDot(true, 2)).toEqual({ kind: "free", count: 2 });
  });
});
