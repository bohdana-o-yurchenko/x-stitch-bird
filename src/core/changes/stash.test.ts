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
  ["stash.receive", t(1, 0, { ordered: { skeins: 2 } }), []],
  ["stash.cancelOrder", t(1, 0, { ordered: { skeins: 2 } }), []],
  ["stash.note", t(1), ["for the owl"]],
  ["stash.put", t(1), [t(4, 2)]],
  ["stash.remove", t(1), []],
];

describe("stash changes", () => {
  it.each(SAMPLES)("%s is pure: the same input gives the same output, the input untouched", (name, item, args) => {
    const def = CHANGES[name] as unknown as ChangeDef<StashItem, unknown[]>;
    const before = JSON.stringify(item);
    const a = def.run(item ? structuredClone(item) : null, ...args), c = def.run(item, ...args);
    expect(JSON.stringify(item)).toBe(before);
    expect(a).toEqual(c);
  });

  it.each(SAMPLES)("%s writes only what it declares", (name, item, args) => {
    const def = CHANGES[name] as unknown as ChangeDef<StashItem, unknown[]>;
    if (def.writes["*"]) return;
    const out = itemOf(def.run(item, ...args));
    if (out === undefined || out === null || !item) return;
    const keys = new Set([...Object.keys(item), ...Object.keys(out)]);
    const changed = [...keys].filter((k) => JSON.stringify((item as unknown as Record<string, unknown>)[k]) !== JSON.stringify((out as unknown as Record<string, unknown>)[k]));
    expect(changed.filter((k) => !(k in def.writes))).toEqual([]);
  });

  it("redone on a newer copy, both intents count: −1 and −1 are −2; an order and a take both stay", () => {
    const server = t(3);
    const mine = itemOf(stashStep.run(server, of, "skein", -1, DMC))!;
    const theirs = itemOf(stashStep.run(server, of, "skein", -1, DMC))!;
    expect(itemOf(stashStep.run(theirs, of, "skein", -1, DMC))).toEqual(t(1));
    expect(mine).toEqual(t(2));
    const ordered = itemOf(stashOrder.run(server, of, { skeins: 2 }))!;
    expect(itemOf(stashStep.run(ordered, of, "skein", -1, DMC))).toMatchObject({ skeins: 2, ordered: { skeins: 2 } });
  });

  it("clamps at 0 and says so: two devices used the last skein", () => {
    const last = t(1);
    const afterTheirs = itemOf(stashStep.run(last, of, "skein", -1, DMC));
    expect(afterTheirs).toBeNull(); // nothing left: the entry goes
    expect(stashStep.run(null, of, "skein", -1, DMC)).toEqual({ item: null, clamped: true });
    expect(stashStep.run(t(0, 0.5), of, "skein", -1, DMC)).toEqual({ item: t(0, 0.5), clamped: true });
  });

  it("on a missing item: a step or an addition starts one; the rest have nothing to do", () => {
    expect(itemOf(stashStep.run(null, of, "skein", 1, DMC))).toEqual(t(1));
    expect(itemOf(stashAdd.run(null, of, { skeins: 2 }))).toEqual(t(2));
    expect(itemOf(stashOrder.run(null, of, { skeins: 1 }))).toMatchObject({ skeins: 0, ordered: { skeins: 1 } });
    expect(stashNote.run(null, "x")).toBe("nothing");
    expect(stashReceive.run(null)).toBe("nothing");
    expect(stashCancelOrder.run(t(1))).toBe("nothing");
    expect(stashRemove.run(null)).toBe("nothing");
  });

  it("a note is set (and cleared); a whole entry put; nothing left: removed", () => {
    expect(itemOf(stashNote.run(t(1), "  for the owl "))).toEqual(t(1, 0, { note: "for the owl" }));
    expect(itemOf(stashNote.run(t(1, 0, { note: "x" }), ""))).toEqual(t(1));
    expect(itemOf(stashPut.run(t(1), t(4, 2)))).toEqual(t(4, 2));
    expect(itemOf(stashPut.run(t(1), t(0, 0)))).toBeNull();
    expect(itemOf(stashReceive.run(t(1, 0, { ordered: { skeins: 2 } })))).toEqual(t(3));
  });

  it("every stash change is in the registry, under its kind", () => {
    for (const [name, def] of Object.entries(CHANGES)) expect(name.startsWith(`${def.kind}.`)).toBe(true);
  });
});

describe("a note on two devices (tables 8b)", () => {
  it("a note and a take both stay; the note written last is the one kept", async () => {
    const { rebase } = await import("../sync/rebase");
    const entry = (change: string, args: unknown[], at: number) => ({ kind: "stash" as const, id: "stash:dmc:310", change, args, baseRev: 1, base: {}, changeId: `c${at}`, at });
    const theirs = t(1, 0, { note: "theirs" });
    expect(rebase(theirs as never, [entry("stash.step", [of, "skein", 1, DMC], 1)]).view).toMatchObject({ skeins: 2, note: "theirs" });
    expect(rebase(theirs as never, [entry("stash.note", ["mine"], 2)]).view).toMatchObject({ skeins: 1, note: "mine" });
  });
});

describe("two devices ordering the same colour (mobile 1.7)", () => {
  it("is silent: the time of the order is never told as a clash; the amounts still add", async () => {
    const { rebase } = await import("../sync/rebase");
    const { noticesFor } = await import("../sync/notice");
    const before = t(1);
    const theirs = t(1, 0, { ordered: { skeins: 2 } });
    const entry = { kind: "stash" as const, id: before.id, change: "stash.order", args: [of, { skeins: 1 }], baseRev: 1, base: { ordered: undefined }, changeId: "c", at: 200 };
    const r = rebase(theirs as never, [entry]);
    expect(r.view).toMatchObject({ ordered: { skeins: 3 } });
    expect(noticesFor({ item: theirs as never, rev: 2, changedBy: "other" }, [entry], r, "me", before as never)).toEqual([]);
  });
});
