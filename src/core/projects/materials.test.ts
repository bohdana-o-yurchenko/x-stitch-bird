import { describe, expect, it } from "vitest";
import { plan } from "./plan";
import { newProject, type Project } from "./projects";
import { fabricState, freeFor, materialsShown, pageMode, reservation, rowParts, shopAmount, splitRows, together } from "./materials";

const look = { packOf: () => 500, brandOf: () => "DMC" };
const project = (id: string, name: string, metres: number, o: Partial<Project> = {}): Project => ({
  ...newProject(undefined, name, 1), id: `project:${id}`, status: "planned", sources: { floss: "stash", beads: "stash" }, fabric: { from: "kit" },
  needs: { threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000", metres }], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 } },
  ...o,
});
const stash = [{ id: "stash:dmc:310", what: "thread" as const, ref: "dmc:310", skeins: 0, metres: 20 }];
const line = (o: { short?: number; coming?: number; ref?: string }) => ({ ref: o.ref ?? "x", short: o.short ?? 0, coming: o.coming ?? 0 });

describe("the page by phase", () => {
  it("maps statuses", () => {
    expect([pageMode("wish"), pageMode("kitting"), pageMode("active"), pageMode("paused"), pageMode("done")]).toEqual(["plan", "plan", "stitch", "stitch", "done"]);
  });
  it("puts short first, then on its way; folds the ready; To buy drops them", () => {
    const lines = [line({ ref: "ready" }), line({ ref: "way", coming: 2 }), line({ ref: "short", short: 1 })];
    expect(splitRows(lines, "plan", "all").shown.map((l) => l.ref)).toEqual(["short", "way"]);
    expect(splitRows(lines, "plan", "all").folded.map((l) => l.ref)).toEqual(["ready"]);
    expect(splitRows(lines, "stitch", "buy").folded).toEqual([]);
    expect(splitRows(lines, "done", "all").shown.map((l) => l.ref)).toEqual(["ready", "way", "short"]);
  });
});

describe("the materials of a started project", () => {
  it("open while something is to get, unless closed by hand", () => {
    expect([materialsShown("auto", true), materialsShown("auto", false), materialsShown("closed", true), materialsShown("open", false)]).toEqual([true, false, false, true]);
  });
});

describe("shop amounts", () => {
  it("says skeins and packs, not loose beads, and adds them up", () => {
    expect(shopAmount("skeins", 12, { brand: "DMC" })).toEqual({ unit: "skeins", n: 2 });
    expect(shopAmount("packs", 220, { brand: "X", pack: 500 })).toEqual({ unit: "packs", n: 1 });
    expect(shopAmount("loose", 30, undefined)).toBeNull();
    expect(shopAmount("skeins", 0, { brand: "DMC" })).toBeNull();
    expect(together([{ unit: "skeins", n: 2 }, null, { unit: "skeins", n: 1 }])).toEqual([{ unit: "skeins", n: 3 }]);
  });
});

describe("reservations", () => {
  const made = plan([project("a", "Bird", 16, { rank: 1 }), project("b", "Fox", 8, { rank: 2 })], stash, look);
  const [a, b] = made.projects;
  it("the first says who else needs it, the later one who has it", () => {
    expect(reservation(made, a!, a!.threads[0]!)).toMatchObject({ kind: "also", projects: [{ project: { name: "Fox" } }] });
    expect(reservation(made, b!, b!.threads[0]!)).toMatchObject({ kind: "taken", projects: [{ project: { name: "Bird" } }] });
  });
  it("free is what others didn't take", () => {
    expect(freeFor(made, a!.threads[0]!)).toBe(16);
    expect(freeFor(made, b!.threads[0]!)).toBe(4);
  });
});

describe("a row's lines", () => {
  it("what was ordered for it is set aside, before what's on its way", () => {
    expect(rowParts({ want: 9, would: false, short: 0, fromStash: 0, coming: 9, pinned: 9 }).map((p) => p.is)).toEqual(["setAside", "coming"]);
    expect(rowParts({ want: 9, would: false, short: 4, fromStash: 5, coming: 0, pinned: 0 }).map((p) => p.is)).toEqual(["stash", "short"]);
  });
});

describe("the fabric card", () => {
  const made = plan([project("a", "Bird", 1, { fabric: { from: "stash", ref: "f", name: "F" } })], stash, look);
  const pp = { ...made.projects[0]!, fabric: { ...made.projects[0]!.fabric!, need: { base: "fabric" as const, count: 14, w: 30, h: 30, ref: "f" } } };
  it("says what there is of the piece", () => {
    expect(fabricState(made, pp, { w: 40, h: 40 }, true).is).toBe("piece");
    expect(fabricState(made, pp, { w: 40, h: 40, ordered: true }, true).is).toBe("coming");
    expect(fabricState(made, pp, { w: 10, h: 10 }, false).is).toBe("small");
    expect(fabricState(made, pp, null, false).is).toBe("buy");
  });
});
