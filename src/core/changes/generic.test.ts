import { describe, expect, it } from "vitest";
import { rebase } from "../sync/rebase";
import { noticesFor } from "../sync/notice";
import { applyPatch, diffPatch } from "./generic";
import { CHANGES } from "./registry";

/* B68 B: the changes every kind has — put, remove, patch (only what an edit touched; maps key by key). */

const project = { id: "project:a", name: "Owl", status: "wish", rank: 1, pins: { "dmc:310": 2 }, overrides: {}, note: "x" };

describe("patch", () => {
  it("is what an edit did: fields set or gone, maps key by key", () => {
    const after = { ...project, rank: 3, pins: { "dmc:310": 2, "dmc:321": 1 }, note: undefined };
    const p = diffPatch(project, after as never);
    expect(p).toEqual({ rank: { set: 3 }, pins: { map: { "dmc:321": 1 } }, note: { del: true } });
    expect(applyPatch(project, p)).toEqual({ id: "project:a", name: "Owl", status: "wish", rank: 3, pins: { "dmc:310": 2, "dmc:321": 1 }, overrides: {} });
  });

  it("a move on one device and a pin on another both stay (§4.2)", () => {
    const moved = applyPatch(project, diffPatch(project, { ...project, rank: 5 }));
    const pin = diffPatch(project, { ...project, pins: { "dmc:310": 2, "dmc:666": 4 } });
    const entry = { kind: "project" as const, id: project.id, change: "project.patch", args: [pin], baseRev: 1, base: { }, changeId: "c", at: 1 };
    const r = rebase(moved, [entry]);
    expect(r.view).toMatchObject({ rank: 5, pins: { "dmc:310": 2, "dmc:666": 4 } });
    expect(noticesFor({ item: moved, rev: 2, changedBy: "other" }, [entry], r, "me", project)).toEqual([]);
  });

  it("the same field on both: ours, told (B2); a patch on a removed item has nothing to do", () => {
    const theirs = { ...project, name: "Owl (theirs)" };
    const entry = { kind: "project" as const, id: project.id, change: "project.patch", args: [diffPatch(project, { ...project, name: "Mine" })], baseRev: 1, base: { name: "Owl" }, changeId: "c", at: 1 };
    const r = rebase(theirs, [entry]);
    expect(r.view).toMatchObject({ name: "Mine" });
    expect(noticesFor({ item: theirs, rev: 2, changedBy: "other" }, [entry], r, "me", project)[0]).toMatchObject({ kind: "overridden", fields: ["name"] });
    expect(CHANGES["project.patch"]!.run(null, ...([{ name: { set: "x" } }] as never[]))).toBe("nothing");
  });

  it("every kind has put, remove and patch", () => {
    for (const k of ["want", "project", "progress", "price", "fabric", "floss", "bead", "special", "preset", "check", "tips"])
      for (const c of ["put", "remove", "patch"]) expect(CHANGES[`${k}.${c}`], `${k}.${c}`).toBeDefined();
  });
});
