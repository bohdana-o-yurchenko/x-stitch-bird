import { describe, expect, it } from "vitest";
import { emptyThread, type StashItem } from "../stash/stash";
import { finishStash, leftOf, leftoverRows, split, withLeft, withUsed, type Leftover } from "./leftovers";
import { plan } from "./plan";
import { newProject, type Project } from "./projects";

const look = { packOf: () => 500, brandOf: () => "DMC" };
const t = (code: string, metres: number) => ({ ref: `dmc:${code}`, brand: "DMC", code, name: "", hex: "#000000", metres });
const project = (o: Partial<Project>, threads: ReturnType<typeof t>[]): Project => ({ ...newProject("p1", "Bird", 1), status: "active", ...o, needs: { threads, beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 } } });
const skeins = (code: string, n: number, metres = 0): StashItem => ({ ...emptyThread(`dmc:${code}`), skeins: n, metres });
const row = (o: Partial<Leftover>): Leftover => ({ ref: "dmc:310", kind: "floss", brand: "DMC", code: "310", name: "", hex: "#000", kit: 0, stash: 0, used: 0, ...o });

describe("used and left", () => {
  it("are linked, within what there was", () => {
    const r = row({ kit: 6, stash: 14, used: 12 });
    expect([leftOf(r), withUsed(r, 13).used, leftOf(withUsed(r, 13)), withLeft(r, 5).used, withUsed(r, 99).used, withUsed(r, -1).used]).toEqual([8, 13, 7, 15, 20, 0]);
  });
  it("the kit goes first", () => {
    expect(split(row({ kit: 6, stash: 14, used: 12 }))).toEqual({ fromKit: 6, fromStash: 6, kitLeft: 0 });
    expect(split(row({ kit: 8, used: 5 }))).toEqual({ fromKit: 5, fromStash: 0, kitLeft: 3 });
  });
});

describe("a finished project", () => {
  it("one row per colour: kit's need, the stash's amount where it was taken from", () => {
    const p = project({ sources: { floss: "kit", beads: "kit" }, overrides: { "dmc:321": "stash" }, extra: { "dmc:310": 2 } }, [t("310", 6), t("321", 3), t("666", 1)]);
    const stash = [skeins("310", 1), skeins("321", 1), skeins("666", 1)];
    const [pp] = plan([p], stash, look).projects;
    expect(leftoverRows(pp!, stash, look).map((r) => [r.code, r.kit, r.stash, r.used])).toEqual([["310", 6, 8, 8], ["321", 0, 8, 3], ["666", 1, 0, 1]]);
  });
  it("the stash gives what the kit didn't, the kit's rest is added; the piece in hand is used up", () => {
    const p = project({ sources: { floss: "kit", beads: "kit" }, overrides: { "dmc:321": "stash" }, fabric: { from: "stash", piece: "stash:f~1" } }, [t("310", 10), t("321", 3), t("666", 1)]);
    const stash: StashItem[] = [skeins("321", 1), { id: "stash:f~1", what: "fabric", ref: "f", w: 40, h: 40 }];
    const [pp] = plan([p], stash, look).projects;
    const rows = leftoverRows(pp!, stash, look);
    const out = finishStash(pp!, [withUsed(rows[0]!, 8.5), rows[1]!, rows[2]!], stash, look);
    expect(out.put.map((i) => [i.id, (i as { metres: number }).metres])).toEqual([["stash:dmc:321", 5], ["stash:dmc:310", 1.5]]);
    expect(out.remove).toEqual(["stash:f~1"]);
  });
  it("a piece on its way isn't used up", () => {
    const p = project({ sources: { floss: "kit", beads: "kit" }, fabric: { from: "stash", piece: "stash:f~1" } }, []);
    const stash: StashItem[] = [{ id: "stash:f~1", what: "fabric", ref: "f", w: 40, h: 40, ordered: true }];
    expect(finishStash(plan([p], stash, look).projects[0]!, [], stash, look).remove).toEqual([]);
  });
});
