import { describe, expect, it } from "vitest";
import type { StashItem } from "../stash/stash";
import type { ChangeDef, Outcome } from "./change";
import { CHANGES } from "./registry";
import { stashAdd, stashCancelOrder, stashNote, stashOrder, stashPut, stashReceive, stashRemove, stashStep } from "./stash";

/* B68 §16.2 A: the change functions — pure, honest about what they write, and both intents kept when redone. */

const t = (skeins: number, metres = 0, more: Partial<StashItem> = {}): StashItem => ({ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins, metres, ...more }) as StashItem;
const b = (packs: number, loose = 0): StashItem => ({ id: "stash:bead:00557", what: "bead", ref: "bead:00557", packs, loose, scraps: 0 });
const of = { what: "thread" as const, ref: "dmc:310" };
const DMC = { brand: "DMC" };
const itemOf = <T extends { id: string }>(o: Outcome<T>) => (o === "nothing" ? undefined : o.item);

/** Each change, with inputs to try it on. */
const SAMPLES: [string, StashItem | null, unknown[]][] = [
  ["stash.step", t(2, 1), [of, "skein", -1, DMC]],
  ["stash.step", t(2, 1), [of, "metre", -3, DMC]],
  ["stash.step", null, [of, "skein", 1, DMC]],
  ["stash.step", b(1, 5), [{ what: "bead", ref: "bead:00557" }, "piece", -10, { pack: 50 }]],
  ["stash.add", t(1), [of, { skeins: 2 }]],
  ["stash.order", t(1), [of, { skeins: 3 }]],
  ["stash.receive", t(1, 0, { ordered: { skeins: 2 }, orderedAt: 5 }), []],
  ["stash.cancelOrder", t(1, 0, { ordered: { skeins: 2 }, orderedAt: 5 }), []],
  ["stash.note", t(1), ["for the owl"]],
  ["stash.put", t(1), [t(4, 2)]],
  ["stash.remove", t(1), []],
];

describe("stash changes", () => {
  it.each(SAMPLES)("%s is pure: the same input gives the same output, the input untouched", (name, item, args) => {
    const def = CHANGES[name] as unknown as ChangeDef<StashItem, unknown[]>;
    const before = JSON.stringify(item);
    const a = def.apply(item ? structuredClone(item) : null, ...args), c = def.apply(item, ...args);
    expect(JSON.stringify(item)).toBe(before);
    expect(a).toEqual(c);
  });

  it.each(SAMPLES)("%s writes only what it declares", (name, item, args) => {
    const def = CHANGES[name] as unknown as ChangeDef<StashItem, unknown[]>;
    if (def.writes["*"]) return;
    const out = itemOf(def.apply(item, ...args));
    if (out === undefined || out === null || !item) return;
    const keys = new Set([...Object.keys(item), ...Object.keys(out)]);
    const changed = [...keys].filter((k) => JSON.stringify((item as Record<string, unknown>)[k]) !== JSON.stringify((out as Record<string, unknown>)[k]));
    expect(changed.filter((k) => !(k in def.writes))).toEqual([]);
  });

  it("redone on a newer copy, both intents count: −1 and −1 are −2; an order and a take both stay", () => {
    const server = t(3);
    const mine = itemOf(stashStep.apply(server, of, "skein", -1, DMC))!;
    const theirs = itemOf(stashStep.apply(server, of, "skein", -1, DMC))!;
    expect(itemOf(stashStep.apply(theirs, of, "skein", -1, DMC))).toEqual(t(1));
    expect(mine).toEqual(t(2));
    const ordered = itemOf(stashOrder.apply(server, of, { skeins: 2 }))!;
    expect(itemOf(stashStep.apply(ordered, of, "skein", -1, DMC))).toMatchObject({ skeins: 2, ordered: { skeins: 2 } });
  });

  it("clamps at 0 and says so: two devices used the last skein", () => {
    const last = t(1);
    const afterTheirs = itemOf(stashStep.apply(last, of, "skein", -1, DMC));
    expect(afterTheirs).toBeNull(); // nothing left: the entry goes
    expect(stashStep.apply(null, of, "skein", -1, DMC)).toEqual({ item: null, clamped: true });
    expect(stashStep.apply(t(0, 0.5), of, "skein", -1, DMC)).toEqual({ item: t(0, 0.5), clamped: true });
  });

  it("on a missing item: a step or an addition starts one; the rest have nothing to do", () => {
    expect(itemOf(stashStep.apply(null, of, "skein", 1, DMC))).toEqual(t(1));
    expect(itemOf(stashAdd.apply(null, of, { skeins: 2 }))).toEqual(t(2));
    expect(itemOf(stashOrder.apply(null, of, { skeins: 1 }))).toMatchObject({ skeins: 0, ordered: { skeins: 1 } });
    expect(stashNote.apply(null, "x")).toBe("nothing");
    expect(stashReceive.apply(null)).toBe("nothing");
    expect(stashCancelOrder.apply(t(1))).toBe("nothing");
    expect(stashRemove.apply(null)).toBe("nothing");
  });

  it("a note is set (and cleared); a whole entry put; nothing left: removed", () => {
    expect(itemOf(stashNote.apply(t(1), "  for the owl "))).toEqual(t(1, 0, { note: "for the owl" }));
    expect(itemOf(stashNote.apply(t(1, 0, { note: "x" }), ""))).toEqual(t(1));
    expect(itemOf(stashPut.apply(t(1), t(4, 2)))).toEqual(t(4, 2));
    expect(itemOf(stashPut.apply(t(1), t(0, 0)))).toBeNull();
    expect(itemOf(stashReceive.apply(t(1, 0, { ordered: { skeins: 2 }, orderedAt: 5 })))).toEqual(t(3));
  });

  it("every stash change is in the registry, under its kind", () => {
    for (const [name, def] of Object.entries(CHANGES)) expect(name.startsWith(`${def.kind}.`)).toBe(true);
  });
});
