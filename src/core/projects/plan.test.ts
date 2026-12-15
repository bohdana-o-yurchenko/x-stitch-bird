import { describe, expect, it } from "vitest";
import { addOrdered, emptyThread, receive, type StashItem, type ThreadStash } from "../stash/stash";
import { calcSettings } from "../calculator/fabric";
import { crossMetres } from "../calculator/shopping";
import { addLeftovers, kitLeftovers, lacksOf, plan, rankBetween, takeFromStash, toBuyFor } from "./plan";
import { cleanProject, keepNeeded, newProject, type Needs, type Project } from "./projects";

const t = (ref: string, metres: number) => ({ ref, brand: "DMC", code: ref.slice(4), name: "", hex: "#000000", metres });
const needs = (threads: ReturnType<typeof t>[], beads: Needs["beads"] = []): Needs => ({ threads, beads, fabric: { base: "fabric", count: 14, w: 30, h: 30 } });
const project = (o: Partial<Project>, n: Needs, created = 1): Project => ({ ...newProject("p1", "Bird", created), status: "planned", ...o, needs: n });
const look = { packOf: (ref: string) => (ref.startsWith("bead:") ? 500 : undefined), brandOf: () => "DMC" };
const skeins = (ref: string, n: number, metres = 0): StashItem => ({ ...emptyThread(ref), skeins: n, metres });

describe("projects and the stash (SPEC §15.71–15.72)", () => {
  it("from the kit: nothing booked, nothing to buy; from the stash: booked, and what's missing is bought in whole skeins", () => {
    const kit = project({}, needs([t("dmc:310", 5)]));
    const mine = project({ fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 20), t("dmc:321", 3)]), 2);
    const r = plan([kit, mine], [skeins("dmc:310", 1, 2)], look);
    expect(r.projects.find((p) => p.project === kit)!.threads[0]).toMatchObject({ source: "kit", want: 0, booked: 0, short: 0 });
    expect(r.projects.find((p) => p.project === mine)!.threads.map((l) => [l.booked, l.short])).toEqual([[10, 10], [0, 3]]);
    expect(r.held.get("dmc:310")).toMatchObject({ have: 10, coming: 0, booked: 10 });
    expect(r.toBuy.threads.map((x) => [x.need.ref, x.metres, x.skeins])).toEqual([["dmc:310", 10, 2], ["dmc:321", 3, 1]]);
  });

  it("a colour switched on its own, and a kit's extra from the stash", () => {
    const p = project({ overrides: { "dmc:321": "stash" }, extra: { "dmc:310": 2 } }, needs([t("dmc:310", 20), t("dmc:321", 3)]));
    const [r] = plan([p], [skeins("dmc:310", 1), skeins("dmc:321", 1)], look).projects;
    expect(r!.threads.map((l) => [l.source, l.want, l.booked])).toEqual([["kit", 2, 2], ["stash", 3, 3]]);
  });

  it("a colour stitched with an equivalent takes that one from the stash; what's missing is bought as it", () => {
    const p = project({ status: "planned", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, subs: { "dmc:310": "anchor:403" } }, needs([t("dmc:310", 12)]), 1);
    const r = plan([p], [skeins("anchor:403", 1)], look);
    const l = r.projects[0]!.threads[0]!;
    expect([l.source, l.sub, l.fromStash, l.short]).toEqual(["stash", "anchor:403", 8, 4]);
    expect(r.held.get("anchor:403")!.by).toEqual([{ project: p.id, amount: 8, pinned: false }]);
    expect(r.toBuy.threads.map((x) => [x.need.ref, x.need.brand, x.metres])).toEqual([["anchor:403", "Anchor", 4]]);
  });

  it("a bead stitched with floss: one cross a bead, a floss need in metres — booked, bought and listed as floss", () => {
    const bead = { ref: "bead:00123", brand: "Mill Hill", code: "00123", name: "", hex: "#ff0000", beads: 100 };
    const p = project({ subs: { "bead:00123": "dmc:321" } }, needs([], [bead]), 1);
    const r = plan([p], [], look);
    const per = crossMetres(calcSettings({ count: 14, base: "fabric" }));
    expect(r.projects[0]!.beads).toEqual([]);
    const l = r.projects[0]!.threads[0]!;
    expect([l.need.ref, l.sub, l.source]).toEqual(["bead:00123", "dmc:321", "stash"]);
    expect(l.short).toBeCloseTo(100 * per, 1);
    expect(r.toBuy.threads.map((x) => [x.need.ref, x.need.brand])).toEqual([["dmc:321", "DMC"]]);
  });

  it("floss stitched with a bead: one bead a cross; one's own colour's kind from the look", () => {
    const per = crossMetres(calcSettings({ count: 14, base: "fabric" }));
    const p = project({ subs: { "dmc:310": "custom:b1" } }, needs([t("dmc:310", 10 * per)]), 1);
    const r = plan([p], [], { ...look, kindOf: (ref: string) => (ref === "custom:b1" ? "bead" : undefined) });
    expect(r.projects[0]!.threads).toEqual([]);
    expect(r.projects[0]!.beads.map((l) => [l.need.ref, l.sub, l.short])).toEqual([["dmc:310", "custom:b1", 10]]);
  });

  it("what a project keeps per colour is dropped for colours it no longer needs", () => {
    const p = project({ pins: { "dmc:310": 2, "dmc:999": 3 }, subs: { "dmc:999": "anchor:403" }, overrides: { "dmc:999": "stash" }, extra: { "dmc:310": 1, "dmc:999": 1 } }, needs([t("dmc:310", 8)]), 1);
    const k = keepNeeded(p);
    expect([k.pins, k.subs, k.overrides, k.extra]).toEqual([{ "dmc:310": 2 }, undefined, {}, { "dmc:310": 1 }]);
  });

  it("a wished-for project: in no shared list, but its own lists what it would lack", () => {
    const wish = project({ status: "wish", fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 20)]), 1);
    const r = plan([wish], [skeins("dmc:310", 1)], look);
    expect(r.toBuy.threads).toEqual([]);
    expect(toBuyFor(r.projects[0]!).threads.map((x) => [x.need.ref, x.metres])).toEqual([["dmc:310", 12]]);
  });

  it("stitching, paused, planned, gathered: in that order, whatever their ranks", () => {
    const n = needs([t("dmc:310", 4)]), src = { floss: "stash", beads: "kit" } as const;
    const gathered = project({ status: "gathered", rank: 1, sources: src }, n, 1);
    const planned = project({ status: "planned", rank: 2, sources: src }, n, 2);
    const paused = project({ status: "paused", rank: 3, sources: src }, n, 3);
    const r = plan([gathered, planned, paused], [skeins("dmc:310", 1)], look);
    expect(r.projects.map((p) => [p.project.status, p.place, p.threads[0]!.booked])).toEqual([["paused", 1, 4], ["planned", 2, 4], ["gathered", 3, 0]]);
    expect(r.toBuy.threads[0]!.projects).toEqual([gathered.id]);
  });

  it("in progress takes first, then paused, then planned; finished ones book nothing", () => {
    const planned = project({ fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 8)]), 1);
    const active = project({ status: "active", started: 5, fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 6)]), 2);
    const done = project({ status: "done", fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 8)]), 0);
    const r = plan([planned, done, active], [skeins("dmc:310", 1)], look);
    expect(r.projects.map((p) => [p.project.status, p.threads[0]!.booked, p.threads[0]!.short])).toEqual([["active", 6, 0], ["planned", 2, 6], ["done", 0, 0]]);
  });

  it("fabric from the stash: the chosen piece is booked once; without one, the project lacks fabric", () => {
    const piece: StashItem = { id: "stash:fabric:x~1", what: "fabric", ref: "fabric:x", w: 50, h: 70 };
    const a = project({ fabric: { from: "stash", piece: piece.id }, sources: { floss: "kit", beads: "kit" } }, needs([]), 1);
    const b = project({ fabric: { from: "stash", piece: piece.id }, sources: { floss: "kit", beads: "kit" } }, needs([]), 2);
    const r = plan([a, b], [piece], look);
    expect(r.projects.map((p) => [p.fabric!.piece?.id ?? null, p.fabric!.short])).toEqual([[piece.id, false], [null, true]]);
    expect(r.toBuy.fabrics).toHaveLength(1);
  });

  it("kitting (SPEC §15.87): booked and to buy, after the kitted; a piece on its way is the project's, nothing is lacking", () => {
    const of = (status: Project["status"], created: number) => project({ status, id: `project:${status}`, fabric: { from: "stash" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 6)]), created);
    const r = plan([of("wish", 1), of("kitting", 2), of("gathered", 3)], [skeins("dmc:310", 1)], look);
    expect(r.projects.map((p) => [p.project.status, p.threads[0]!.booked, p.threads[0]!.short])).toEqual([["gathered", 6, 0], ["kitting", 2, 4], ["wish", 0, 6]]);
    expect(r.toBuy.threads.map((x) => [x.need.ref, x.metres])).toEqual([["dmc:310", 4]]);
    const piece: StashItem = { id: "stash:fabric:x~1", what: "fabric", ref: "fabric:x", w: 50, h: 70, ordered: true };
    const one = plan([{ ...of("kitting", 1), fabric: { from: "stash", piece: piece.id } }], [piece], look);
    expect([one.projects[0]!.fabric!.short, one.projects[0]!.fabric!.piece?.ordered]).toEqual([false, true]);
  });

  it("a base got for this project alone (premobile §1.5): short until got — an extra to get, never a fabric to buy", () => {
    const own = (state?: "ordered" | "got", status: Project["status"] = "planned") => project({ status, fabric: { from: "own", base: "wood", count: 16, label: "heart blank", ...(state ? { state } : {}) } }, needs([]));
    const get = plan([own()], [], look), ordered = plan([own("ordered")], [], look), got = plan([own("got")], [], look);
    expect([get, ordered, got].map((r) => r.projects[0]!.fabric!.short)).toEqual([true, true, false]);
    expect(get.projects[0]!.fabric).toMatchObject({ source: "own", piece: null });
    expect(get.toBuy.fabrics).toEqual([]);
    expect(get.toBuy.extras.map((x) => [x.extra.kind, x.extra.text, x.extra.state])).toEqual([["base", "heart blank", "get"]]);
    expect(ordered.toBuy.extras.map((x) => x.extra.state)).toEqual(["ordered"]);
    expect(got.toBuy.extras).toEqual([]);
    expect(got.pieces.size).toBe(0);
    expect([get, got].map((r) => lacksOf(r.projects[0]))).toEqual([1, 0]);
  });

  it("checklist items not got: in the project's extras, to buy, and counted as lacking; a finished project's stays and lacks nothing", () => {
    const items = [{ id: "chk:aaaaaaaa", text: "frame" }, { id: "chk:bbbbbbbb", text: "charm", ordered: true as const }, { id: "chk:cccccccc", text: "bow", done: true as const }];
    const a = project({ checklist: items }, needs([t("dmc:310", 5)]), 1), done = project({ status: "done", checklist: items }, needs([]), 2);
    const r = plan([a, done], [], look);
    expect(r.projects.find((x) => x.project === a)!.extras.map((e) => e.state)).toEqual(["get", "ordered", "got"]);
    expect(r.toBuy.extras.map((x) => [x.project, x.extra.text])).toEqual([[a.id, "frame"], [a.id, "charm"]]);
    expect(r.projects.map((x) => lacksOf(x))).toEqual([2, 0]); // the kit's floss lacks nothing; two extras to get
    expect(r.projects.find((x) => x.project === done)!.extras).toHaveLength(3);
  });

  it("a wished-for project's extras are what it would get: on its own list, not on the shopping list", () => {
    const w = project({ status: "wish", fabric: { from: "own", base: "plastic", label: "blank" }, checklist: [{ id: "chk:aaaaaaaa", text: "frame" }] }, needs([]));
    const r = plan([w], [], look);
    expect(r.toBuy.extras).toEqual([]);
    expect(toBuyFor(r.projects[0]!).extras.map((x) => x.extra.text)).toEqual(["blank", "frame"]);
    expect(lacksOf(r.projects[0])).toBe(2);
  });

  it("a wished-for project's fabric is what it would lack: on its own list, books nothing, not on the shopping list", () => {
    const piece: StashItem = { id: "stash:fabric:x~1", what: "fabric", ref: "fabric:x", w: 50, h: 70 };
    const none = project({ status: "wish", fabric: { from: "stash" } }, needs([]));
    const r = plan([none], [piece], look);
    expect(r.projects[0]!.fabric).toMatchObject({ short: true, would: true, piece: null });
    expect(r.toBuy.fabrics).toEqual([]);
    expect(toBuyFor(r.projects[0]!).fabrics.map((f) => f.project)).toEqual([none.id]);
    expect(lacksOf(r.projects[0])).toBe(1);
    // the chosen piece is free: it would have it, but books nothing
    const chosen = project({ status: "wish", fabric: { from: "stash", piece: piece.id } }, needs([]));
    const c = plan([chosen], [piece], look);
    expect(c.projects[0]!.fabric).toMatchObject({ short: false, would: true, piece: null });
    expect(c.pieces.size).toBe(0);
    // taken by a project in the queue: it would lack one
    const planned = project({ fabric: { from: "stash", piece: piece.id } }, needs([]), 2);
    const both = plan([chosen, planned], [piece], look);
    expect(both.projects.find((p) => p.project === chosen)!.fabric).toMatchObject({ short: true, would: true });
  });

  it("a wished-for project's own blank: to get, a row of its fabric (not a fabric to buy)", () => {
    const w = project({ status: "wish", fabric: { from: "own", base: "wood", label: "blank" } }, needs([]));
    const r = plan([w], [], look);
    expect(r.projects[0]!.fabric).toMatchObject({ short: true, would: true });
    expect(toBuyFor(r.projects[0]!).fabrics).toEqual([]);
    expect(lacksOf(r.projects[0])).toBe(1);
  });

  it("finishing takes loose metres first, then opens skeins; beads from loose, then packs", () => {
    const p = project({ fabric: { from: "kit" }, sources: { floss: "stash", beads: "stash" } }, needs([t("dmc:310", 11)], [{ ref: "bead:00557", brand: "Mill Hill", code: "00557", name: "", hex: "#000000", beads: 520, pack: 500 }]));
    const stash: StashItem[] = [skeins("dmc:310", 3, 2), { id: "stash:bead:00557", what: "bead", ref: "bead:00557", packs: 2, loose: 30, scraps: 0 }];
    const [r] = plan([p], stash, look).projects;
    const after = takeFromStash(r!, stash, look);
    expect(after[0]).toMatchObject({ skeins: 1, metres: 7 });
    expect(after[1]).toMatchObject({ packs: 1, loose: 10 });
  });

  it("only well-formed projects are kept", () => {
    const ok = project({}, needs([t("dmc:310", 5)]));
    expect(cleanProject(JSON.parse(JSON.stringify(ok)))).toEqual(ok);
    for (const bad of [{ ...ok, id: "x" }, { ...ok, status: "lost" }, { ...ok, sources: { floss: "kit" } }, { ...ok, overrides: { "dmc:310": "shop" } }, { ...ok, name: " " }])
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

  it("a project one wishes to stitch takes nothing: it says what it would lack of what's left, and isn't bought for", () => {
    const planned = project({ fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 6)]), 1);
    const wish = project({ status: "wish", fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 5)]), 0);
    const r = plan([wish, planned], [skeins("dmc:310", 1)], look);
    const w = r.projects.find((p) => p.project === wish)!;
    expect([w.place, w.threads[0]!.booked, w.threads[0]!.short, w.threads[0]!.would]).toEqual([null, 0, 3, true]);
    expect(r.projects.find((p) => p.project === planned)!.threads[0]!.booked).toBe(6);
    expect(r.toBuy.threads).toEqual([]);
  });

  it("the queue: those being stitched first, then the rest as arranged; each project's place", () => {
    const a = project({ rank: 5, fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 8)]), 1);
    const b = project({ rank: 1, fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 8)]), 2);
    const c = project({ status: "active", rank: 9, fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 4)]), 3);
    const r = plan([a, b, c], [skeins("dmc:310", 1, 4)], look);
    expect(r.projects.map((p) => [p.project, p.place, p.threads[0]!.booked])).toEqual([[c, 1, 4], [b, 2, 8], [a, 3, 0]]);
    expect(r.held.get("dmc:310")!.by.map((x) => [x.project === c.id ? "c" : x.project === b.id ? "b" : "a", x.amount])).toEqual([["c", 4], ["b", 8]]);
    expect(rankBetween(1, 5)).toBe(3);
    expect(rankBetween(undefined, 1)).toBeLessThan(1);
  });

  it("what's on its way counts as supply — after the stash; finishing takes only what's in the stash", () => {
    const p = project({ fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 12)]));
    const coming = addOrdered({ ...skeins("dmc:310", 1) } as ThreadStash, { skeins: 1 });
    const [r] = plan([p], [coming], look).projects;
    expect([r!.threads[0]!.fromStash, r!.threads[0]!.coming, r!.threads[0]!.short]).toEqual([8, 4, 0]);
    expect(takeFromStash(r!, [coming], look)[0]).toMatchObject({ skeins: 0, ordered: { skeins: 1 } });
    expect(receive(coming)).toEqual({ ...skeins("dmc:310", 2) });
  });

  it("ordered for a project, it's that project's — even when an earlier one wants it", () => {
    const first = project({ rank: 1, fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 8)]), 1);
    const second = project({ rank: 2, pins: { "dmc:310": 8 }, fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 8)]), 2);
    const r = plan([first, second], [addOrdered(emptyThread("dmc:310"), { skeins: 1 })], look);
    const [a, b] = [r.projects.find((x) => x.project === first)!, r.projects.find((x) => x.project === second)!];
    expect([a.threads[0]!.short, b.threads[0]!.coming, b.threads[0]!.pinned]).toEqual([8, 8, 8]);
    expect(r.toBuy.threads.map((x) => [x.skeins, x.projects])).toEqual([[1, [first.id]]]);
    // a project that got some both pinned and from the queue is one line
    const both = project({ rank: 3, pins: { "dmc:310": 2 }, fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" } }, needs([t("dmc:310", 6)]), 3);
    expect(plan([both], [skeins("dmc:310", 1)], look).held.get("dmc:310")!.by).toEqual([{ project: both.id, amount: 6, pinned: true }]);
  });
});
