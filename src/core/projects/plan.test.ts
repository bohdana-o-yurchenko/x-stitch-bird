import { describe, expect, it } from "vitest";
import { emptyThread, type StashItem } from "../stash/stash";
import { addLeftovers, kitLeftovers, plan, takeFromStash } from "./plan";
import { cleanProject, newProject, type Needs, type Project } from "./projects";

const t = (ref: string, metres: number) => ({ ref, brand: "DMC", code: ref.slice(4), name: "", hex: "#000000", metres });
const needs = (threads: ReturnType<typeof t>[], beads: Needs["beads"] = []): Needs => ({ threads, beads, fabric: { base: "fabric", count: 14, w: 30, h: 30 } });
const project = (o: Partial<Project>, n: Needs, created = 1): Project => ({ ...newProject("p1", "Bird", created), ...o, needs: n });
const look = { packOf: (ref: string) => (ref.startsWith("bead:") ? 500 : undefined), brandOf: () => "DMC" };
const skeins = (ref: string, n: number, metres = 0): StashItem => ({ ...emptyThread(ref), skeins: n, metres });

describe("projects and the stash (SPEC §15.71–15.72)", () => {
  it("from the kit: nothing booked, nothing to buy; from the stash: booked, and what's missing is bought in whole skeins", () => {
    const kit = project({}, needs([t("dmc:310", 5)]));
    const mine = project({ sources: { fabric: "kit", floss: "stash", beads: "kit" } }, needs([t("dmc:310", 20), t("dmc:321", 3)]), 2);
    const r = plan([kit, mine], [skeins("dmc:310", 1, 2)], look);
    expect(r.projects.find((p) => p.project === kit)!.threads[0]).toMatchObject({ source: "kit", want: 0, booked: 0, short: 0 });
    expect(r.projects.find((p) => p.project === mine)!.threads.map((l) => [l.booked, l.short])).toEqual([[10, 10], [0, 3]]);
    expect(r.held.get("dmc:310")).toEqual({ have: 10, booked: 10 });
    expect(r.toBuy.threads.map((x) => [x.need.ref, x.metres, x.skeins])).toEqual([["dmc:310", 10, 2], ["dmc:321", 3, 1]]);
  });

  it("a colour switched on its own, and a kit's extra from the stash", () => {
    const p = project({ overrides: { "dmc:321": "stash" }, extra: { "dmc:310": 2 } }, needs([t("dmc:310", 20), t("dmc:321", 3)]));
    const [r] = plan([p], [skeins("dmc:310", 1), skeins("dmc:321", 1)], look).projects;
    expect(r!.threads.map((l) => [l.source, l.want, l.booked])).toEqual([["kit", 2, 2], ["stash", 3, 3]]);
  });

  it("in progress takes first, then paused, then planned; finished ones book nothing", () => {
    const planned = project({ sources: { fabric: "kit", floss: "stash", beads: "kit" } }, needs([t("dmc:310", 8)]), 1);
    const active = project({ status: "active", started: 5, sources: { fabric: "kit", floss: "stash", beads: "kit" } }, needs([t("dmc:310", 6)]), 2);
    const done = project({ status: "done", sources: { fabric: "kit", floss: "stash", beads: "kit" } }, needs([t("dmc:310", 8)]), 0);
    const r = plan([planned, done, active], [skeins("dmc:310", 1)], look);
    expect(r.projects.map((p) => [p.project.status, p.threads[0]!.booked, p.threads[0]!.short])).toEqual([["active", 6, 0], ["planned", 2, 6], ["done", 0, 0]]);
  });

  it("fabric from the stash: the chosen piece is booked once; without one, the project lacks fabric", () => {
    const piece: StashItem = { id: "stash:fabric:x~1", what: "fabric", ref: "fabric:x", w: 50, h: 70 };
    const a = project({ sources: { fabric: "stash", floss: "kit", beads: "kit" }, piece: piece.id }, needs([]), 1);
    const b = project({ sources: { fabric: "stash", floss: "kit", beads: "kit" }, piece: piece.id }, needs([]), 2);
    const r = plan([a, b], [piece], look);
    expect(r.projects.map((p) => [p.fabric!.piece?.id ?? null, p.fabric!.short])).toEqual([[piece.id, false], [null, true]]);
    expect(r.toBuy.fabrics).toHaveLength(1);
  });

  it("finishing takes loose metres first, then opens skeins; beads from loose, then packs", () => {
    const p = project({ sources: { fabric: "kit", floss: "stash", beads: "stash" } }, needs([t("dmc:310", 11)], [{ ref: "bead:00557", brand: "Mill Hill", code: "00557", name: "", hex: "#000000", beads: 520, pack: 500 }]));
    const stash: StashItem[] = [skeins("dmc:310", 3, 2), { id: "stash:bead:00557", what: "bead", ref: "bead:00557", packs: 2, loose: 30, scraps: 0 }];
    const [r] = plan([p], stash, look).projects;
    const after = takeFromStash(r!, stash, look);
    expect(after[0]).toMatchObject({ skeins: 1, metres: 7 });
    expect(after[1]).toMatchObject({ packs: 1, loose: 10 });
  });

  it("only well-formed projects are kept", () => {
    const ok = project({}, needs([t("dmc:310", 5)]));
    expect(cleanProject(JSON.parse(JSON.stringify(ok)))).toEqual(ok);
    for (const bad of [{ ...ok, id: "x" }, { ...ok, status: "lost" }, { ...ok, sources: { fabric: "kit" } }, { ...ok, overrides: { "dmc:310": "shop" } }, { ...ok, name: " " }])
      expect(cleanProject(bad)).toBeNull();
  });

  it("a kit's leftovers: every kit colour from zero; what's set is added to the stash on top of what was taken", () => {
    const p = project({ overrides: { "dmc:321": "stash" } }, needs([t("dmc:310", 10), t("dmc:321", 3), t("dmc:666", 1)]));
    const [r] = plan([p], [skeins("dmc:310", 1), skeins("dmc:321", 1)], look).projects;
    expect(kitLeftovers(r!).map((l) => [l.need.ref, l.metres])).toEqual([["dmc:310", 0], ["dmc:666", 0]]);
    const left = kitLeftovers(r!).map((l) => (l.need.ref === "dmc:310" ? { ...l, metres: 1.5 } : l));
    const stash = [skeins("dmc:310", 1), skeins("dmc:321", 1)];
    const after = addLeftovers(takeFromStash(r!, stash, look), stash, left);
    expect(after.map((i) => [i.id, (i as { skeins: number }).skeins, (i as { metres: number }).metres])).toEqual([["stash:dmc:321", 0, 5], ["stash:dmc:310", 1, 1.5]]);
  });
});
