import { describe, expect, it } from "vitest";
import { emptyThread, type BeadStash, type StashItem } from "../stash/stash";
import { addLeftovers, finishStash, kitLeftovers, withLeft, type KitLeftover } from "./leftovers";
import { plan } from "./plan";
import { newProject, type Project } from "./projects";

const look = { packOf: () => 500, brandOf: () => "DMC" };
const t = (code: string, metres: number) => ({ ref: `dmc:${code}`, brand: "DMC", code, name: "", hex: "#000000", metres });
const project = (o: Partial<Project>, threads: ReturnType<typeof t>[]): Project => ({ ...newProject("p1", "Bird", 1), status: "active", ...o, needs: { threads, beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 } } });
const skeins = (code: string, n: number, metres = 0): StashItem => ({ ...emptyThread(`dmc:${code}`), skeins: n, metres });
const row = (o: Partial<KitLeftover>): KitLeftover => ({ ref: "dmc:310", kind: "floss", unit: "m", brand: "DMC", code: "310", name: "", hex: "#000", left: 0, ...o });

describe("finishing a project", () => {
  it("what it set aside leaves the stash; the piece in hand is used up", () => {
    const p = project({ sources: { floss: "kit", beads: "kit" }, overrides: { "dmc:321": "stash" }, fabric: { from: "stash", piece: "stash:f~1" } }, [t("310", 10), t("321", 3)]);
    const stash: StashItem[] = [skeins("310", 1), skeins("321", 1), { id: "stash:f~1", what: "fabric", ref: "f", w: 40, h: 40 }];
    const out = finishStash(plan([p], stash, look).projects[0]!, stash, look);
    expect(out.put.map((i) => [i.id, (i as { skeins: number }).skeins, (i as { metres: number }).metres])).toEqual([["stash:dmc:321", 0, 5]]);
    expect(out.remove).toEqual(["stash:f~1"]);
  });
  it("a piece on its way isn't used up", () => {
    const p = project({ sources: { floss: "kit", beads: "kit" }, fabric: { from: "stash", piece: "stash:f~1" } }, []);
    const stash: StashItem[] = [{ id: "stash:f~1", what: "fabric", ref: "f", w: 40, h: 40, ordered: true }];
    expect(finishStash(plan([p], stash, look).projects[0]!, stash, look).remove).toEqual([]);
  });
});

describe("kit leftovers", () => {
  it("one row per colour taken from the kit, nothing left yet; the stash's colours aren't asked", () => {
    const p = project({ sources: { floss: "kit", beads: "kit" }, overrides: { "dmc:321": "stash" } }, [t("310", 6), t("321", 3), t("666", 1)]);
    const [pp] = plan([p], [], look).projects;
    expect(kitLeftovers(pp!).map((r) => [r.code, r.unit, r.left])).toEqual([["310", "m", 0], ["666", "m", 0]]);
  });
  it("never below 0; beads whole", () => {
    expect([withLeft(row({}), -2).left, withLeft(row({}), 1.26).left, withLeft(row({ kind: "beads", unit: "beads" }), 12.6).left]).toEqual([0, 1.3, 13]);
  });
  it("added to the colour's entry, or a new one; nothing for 0", () => {
    const stash = [skeins("310", 2, 1)];
    const out = addLeftovers([row({ left: 2.5 }), row({ ref: "dmc:666", code: "666", left: 1 }), row({ ref: "dmc:321", code: "321" })], stash);
    expect(out.map((i) => [i.id, (i as { skeins: number }).skeins, (i as { metres: number }).metres])).toEqual([["stash:dmc:310", 2, 3.5], ["stash:dmc:666", 0, 1]]);
  });
  it("beads by count as loose ones, Preciosa's in grams", () => {
    const out = addLeftovers([row({ ref: "bead:1", kind: "beads", unit: "beads", left: 40 }), row({ ref: "preciosa:00050", kind: "beads", unit: "g", left: 3.5 })], []) as BeadStash[];
    expect(out.map((i) => [i.loose, i.grams ?? 0])).toEqual([[40, 0], [0, 3.5]]);
  });
});
