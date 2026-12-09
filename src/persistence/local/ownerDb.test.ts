import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import type { Entry } from "@/core/sync/rebase";
import { openOwnerDb, ownerDbName } from "./ownerDb";

/* B68 §7.1, §7.9: the owner's database — one per person, a change and its entry in one transaction. */

const entry = (n: number): Entry => ({ kind: "stash", id: "stash:dmc:310", change: "stash.step", args: [n], baseRev: 0, base: null, changeId: `c${n}`, at: n });

describe("the owner's database", () => {
  it("is named per person; keeps records, the outbox in order, problems and meta", async () => {
    expect(ownerDbName("u1")).toBe("xbird-u-u1");
    const db = await openOwnerDb("u1");
    const a = entry(1), b = entry(2);
    await db.write({ put: [{ kind: "stash", id: "stash:dmc:310", rev: 0, server: null, view: { id: "stash:dmc:310", skeins: 1 } }], addEntries: [a, b], meta: { cursor: 7, clientId: "c-x" } });
    expect([a.key, b.key].every((k) => typeof k === "number")).toBe(true);
    const all = await db.load();
    expect(all.records).toHaveLength(1);
    expect(all.outbox.map((e) => e.changeId)).toEqual(["c1", "c2"]);
    expect(all.meta).toMatchObject({ cursor: 7, clientId: "c-x" });
    await db.write({ removeEntries: [a.key!], updateEntries: [{ ...b, baseRev: 3 }], addProblems: [{ entry: a, error: "invalid", at: 1 }] });
    expect((await db.outbox()).map((e) => [e.changeId, e.baseRev])).toEqual([["c2", 3]]);
    expect((await db.problems()).map((p) => p.error)).toEqual(["invalid"]);
    expect(await db.records([["stash", "stash:dmc:310"], ["stash", "nope"]])).toHaveLength(1);
    db.close();
    // another person's is another database
    const other = await openOwnerDb("u2");
    expect((await other.load()).outbox).toEqual([]);
    other.close();
  });

  it("a write that fails leaves nothing of it: the item and its entry together or not at all", async () => {
    const db = await openOwnerDb("u3");
    // an entry that can't be stored (a function can't be cloned): the whole transaction is refused
    await expect(db.write({ put: [{ kind: "stash", id: "stash:x", rev: 0, server: null, view: { id: "stash:x" } }], addEntries: [{ ...entry(1), args: [() => 1] }] })).rejects.toBeTruthy();
    expect(await db.load()).toMatchObject({ records: [], outbox: [] });
    db.close();
  });

  it("clear: everything goes (Reset this device)", async () => {
    const db = await openOwnerDb("u4");
    await db.write({ addEntries: [entry(1)], meta: { cursor: 3 } });
    await db.clear();
    expect(await db.load()).toEqual({ records: [], outbox: [], problems: [], meta: {} });
    db.close();
  });
});
