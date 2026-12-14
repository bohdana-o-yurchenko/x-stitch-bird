import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shoppingList } from "../calculator/shopping";
import { parsePattern } from "../formats/json/parse";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { cleanProject, makerChoices, needsOf, newProject, onFabric, readProject, withDate, withEvent, type Project, type ProjectFabric } from "./projects";

describe("a project's needs (SPEC §15.71)", () => {
  it("come from the pattern's shopping list — floss in metres, beads, the fabric to cut — and are stored as they are", () => {
    const { pattern } = parsePattern(JSON.parse(readFileSync(new URL("../../../tests/fixtures/1.json", import.meta.url), "utf8")), ALL_SYMBOLS);
    const needs = needsOf(pattern, shoppingList(pattern));
    expect(needs.threads.length).toBeGreaterThan(0);
    expect(needs.fabric).toMatchObject({ base: "fabric", count: 14 });
    const p = { ...newProject(pattern.id, "Bird"), needs, needsAt: 5 };
    expect(cleanProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });

  it("on the project's own fabric (SPEC §15.88): another count — smaller, less floss — the pattern untouched", () => {
    const { pattern } = parsePattern(JSON.parse(readFileSync(new URL("../../../tests/fixtures/1.json", import.meta.url), "utf8")), ALL_SYMBOLS);
    const fabric = { from: "kit" as const, ref: "fabric:dmc-aida-18/White", name: "DMC Aida 18 ct · White", count: 18 };
    const as = needsOf(pattern, shoppingList(pattern)), p18 = onFabric(pattern, fabric), on = needsOf(p18, shoppingList(p18));
    expect(on.fabric).toMatchObject({ count: 18, ref: fabric.ref, name: fabric.name });
    expect(on.fabric.w).toBeLessThan(as.fabric.w);
    expect(on.threads.reduce((a, t) => a + t.metres, 0)).toBeLessThan(as.threads.reduce((a, t) => a + t.metres, 0));
    expect([pattern.count, on.stitches]).toEqual([14, as.stitches]);
    expect(onFabric(pattern, undefined)).toBe(pattern);
  });

  it("on a base of its own (B42): a plastic or wooden blank of a count, or any fabric of a count — the real fabric let go", () => {
    const { pattern } = parsePattern(JSON.parse(readFileSync(new URL("../../../tests/fixtures/1.json", import.meta.url), "utf8")), ALL_SYMBOLS);
    const withRef = { ...pattern, fabricRef: { id: "fabric:dmc-aida-14/White", name: "DMC Aida 14 ct · White" } };
    const wood = onFabric(withRef, { from: "kit", base: "wood", count: 16 });
    expect([wood.base, wood.count, wood.fabricRef]).toEqual(["wood", 16, undefined]);
    expect(needsOf(wood, shoppingList(wood)).fabric).toMatchObject({ base: "wood", count: 16 });
    const any = onFabric(withRef, { from: "kit", count: 18 });
    expect([any.base, any.count, any.fabricRef]).toEqual(["fabric", 18, undefined]);
    expect(withRef.fabricRef).toBeDefined();
  });

  it("a base is kept as stored; a blank never keeps a fabric's name, a piece or a stash source", () => {
    for (const fabric of [{ from: "kit" as const, base: "plastic" as const, count: 7 }, { from: "own" as const, base: "wood" as const, count: 14, thickness: 2.5, label: "heart blank", state: "ordered" as const }, { from: "kit" as const, count: 16 }]) {
      const p = { ...newProject(undefined, "Bird"), fabric };
      expect(cleanProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
    }
    const mix = cleanProject({ ...newProject(undefined, "Bird"), fabric: { from: "stash", base: "wood", count: 14, ref: "fabric:own-abcd", name: "Mine", piece: "stash:x" } })!;
    expect(mix.fabric).toEqual({ from: "own", base: "wood", count: 14 });
    // cloth is never one's own: the leftovers go through the stash
    expect(cleanProject({ ...newProject(undefined, "Bird"), fabric: { from: "own", label: "x", state: "got" } })!.fabric).toEqual({ from: "kit" });
  });

  it("its file and fabric are kept only when well-formed — a bad part drops that field, never the project", () => {
    const file = { id: `img:${"a".repeat(32)}`, name: "bird.oxs", size: 1200, w: 60, h: 40 }, fabric = { from: "kit" as const, ref: "fabric:own-abcd", name: "Mine", count: 16 };
    const p = { ...newProject(undefined, "Bird"), file, fabric };
    expect(cleanProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
    for (const bad of [{ ...file, id: "img:x" }, { ...file, size: -1 }, { ...file, name: " " }, "x"]) expect(cleanProject({ ...p, file: bad })).not.toHaveProperty("file");
    expect(cleanProject({ ...p, fabric: { ...fabric, ref: "dmc:310" } })!.fabric).toEqual({ from: "kit", count: 16 });
    expect(cleanProject({ ...p, fabric: { ...fabric, count: 0, thickness: 99, piece: "x", state: "got", from: "nope" } })!.fabric).toEqual({ from: "kit", ref: fabric.ref, name: "Mine" });
    expect(cleanProject({ ...p, fabric: 5 })!.fabric).toEqual({ from: "kit" });
    expect(cleanProject({ ...p, fabric: { base: "stone", count: 14, ref: 5 } })!.fabric).toEqual({ from: "kit", count: 14 });
  });
});

describe("a project's fabric in its old shape (premobile §4)", () => {
  const old = (o: Record<string, unknown>) => {
    const { fabric: _, ...p } = newProject(undefined, "Bird");
    void _;
    return { ...p, ...o };
  };
  it("sources.fabric and piece fold in; a base from the stash is a one-off; none is the kit", () => {
    const s = (fabric: string) => ({ fabric, floss: "kit", beads: "kit" });
    const a = cleanProject(old({ sources: s("stash"), piece: "stash:fabric:x~1", fabric: { ref: "fabric:own-abcd", name: "Mine", count: 16 } }))!;
    expect(a.fabric).toEqual({ from: "stash", piece: "stash:fabric:x~1", ref: "fabric:own-abcd", name: "Mine", count: 16 });
    expect(a.sources.fabric).toBe("stash");
    expect(cleanProject(old({ sources: s("stash"), fabric: { base: "wood", count: 16 } }))!.fabric).toEqual({ from: "own", base: "wood", count: 16 });
    expect(cleanProject(old({ sources: s("kit") }))!.fabric).toEqual({ from: "kit" });
    expect(cleanProject(old({ sources: s("kit"), fabric: { count: 18 } }))!.fabric).toEqual({ from: "kit", count: 18 });
    // a piece of another fabric than the project's: both kept as they are; its needs are worked out again
    const other = cleanProject(old({ sources: s("stash"), piece: "stash:fabric:y~1", fabric: { ref: "fabric:own-abcd", name: "Mine", count: 16 }, needs: null, needsAt: 9 }))!;
    expect(other.fabric.piece).toBe("stash:fabric:y~1");
    expect(other).not.toHaveProperty("needsAt");
  });
  it("the mirror — sources.fabric always, piece on a write — keeps an older dev tab able to read it", () => {
    const p = { ...newProject(undefined, "Bird"), fabric: { from: "stash" as const, piece: "stash:fabric:x~1" }, sources: { fabric: "kit" as const, floss: "kit" as const, beads: "kit" as const } };
    const read = cleanProject(JSON.parse(JSON.stringify(p)))!, written = cleanProject(JSON.parse(JSON.stringify(p)), {})!;
    expect(read.sources.fabric).toBe("stash");
    expect(read).not.toHaveProperty("piece");
    expect(written).toMatchObject({ piece: "stash:fabric:x~1", sources: { fabric: "stash" } });
    expect(cleanProject({ ...p, fabric: { from: "own", base: "wood", piece: "x" } }, {})).not.toHaveProperty("piece");
  });
  it("a device reads a stored project in the new shape — the old one brought up to date, the new one untouched", () => {
    const { fabric: _, ...old } = newProject(undefined, "Bird");
    void _;
    const wood = readProject({ ...old, sources: { fabric: "stash", floss: "kit", beads: "kit" }, fabric: { base: "wood", count: 16 } } as never);
    expect(wood.fabric).toEqual({ from: "own", base: "wood", count: 16 });
    expect(readProject(old as never).fabric).toEqual({ from: "kit" });
    // not a project at all (it fails its cleaner): it still has a fabric
    expect(readProject({ id: "x", sources: {} } as never).fabric).toEqual({ from: "kit" });
    const now = { ...newProject(undefined, "Bird"), fabric: { from: "stash" as const, piece: "stash:q" } };
    expect(readProject(now)).toBe(now);
  });
  it("unknown fields of a newer app stay", () => {
    expect(cleanProject({ ...newProject(undefined, "Bird"), future: { a: 1 } })).toMatchObject({ future: { a: 1 } });
  });
});

describe("a project's checklist (premobile §2)", () => {
  const item = (n: string, o: Record<string, unknown> = {}) => ({ id: `chk:${n.padEnd(8, "0")}`, text: `thing ${n}`, ...o });
  it("is kept as it was added; flags only true; ordered goes when ticked", () => {
    const p = { ...newProject(undefined, "Bird"), checklist: [item("a"), item("b", { ordered: true }), item("c", { done: true, ordered: true }), item("d", { done: false, ordered: "yes" })] };
    expect(cleanProject(JSON.parse(JSON.stringify(p)))!.checklist).toEqual([item("a"), item("b", { ordered: true }), item("c", { done: true }), item("d")]);
  });
  it("drops what isn't one: bad ids, doubles (the first wins), empty text; cuts long text on a write; keeps 200", () => {
    const list = [item("a"), item("a", { text: "again" }), { id: "chk:BAD", text: "x" }, item("e", { text: "  " }), { id: "chk:abcdefg1", text: 5 }, item("f", { text: "x".repeat(300) })];
    const read = cleanProject({ ...newProject(undefined, "Bird"), checklist: list })!.checklist!;
    expect(read.map((i) => i.text.length)).toEqual([7, 300]);
    expect(cleanProject({ ...newProject(undefined, "Bird"), checklist: list }, {})!.checklist![1]!.text).toHaveLength(200);
    const many = Array.from({ length: 250 }, (_, n) => ({ id: `chk:${String(n).padStart(8, "0")}`, text: "x" }));
    expect(cleanProject({ ...newProject(undefined, "Bird"), checklist: many })!.checklist).toHaveLength(200);
    expect(cleanProject({ ...newProject(undefined, "Bird"), checklist: [] })).not.toHaveProperty("checklist");
  });
});

describe("a pattern on a project's base (premobile §1.4)", () => {
  const { pattern } = parsePattern(JSON.parse(readFileSync(new URL("../../../tests/fixtures/1.json", import.meta.url), "utf8")), ALL_SYMBOLS);
  const thick = { ...pattern, base: "fabric" as const, thickness: 0.6 };
  const at = (fabric: ProjectFabric) => onFabric(thick, fabric).thickness;
  it("the thickness is the project's, else the base's own — the pattern's only while the base is the pattern's", () => {
    expect(at({ from: "kit" })).toBe(0.6); // as the pattern says
    expect(at({ from: "kit", count: 16 })).toBe(0.6); // fabric on fabric: the pattern's
    expect(at({ from: "own", base: "wood", count: 16 })).toBeUndefined(); // → the base's own: 3 mm
    expect(at({ from: "own", base: "wood", count: 16, thickness: 2.5 })).toBe(2.5);
    expect(at({ from: "kit", base: "plastic", count: 7 })).toBeUndefined(); // → 1.2
  });
  it("floss goes through the base: wood costs more than fabric, a finer count less", () => {
    const metres = (f: ProjectFabric) => { const q = onFabric(thick, f); return needsOf(q, shoppingList(q)).threads.reduce((a, t) => a + t.metres, 0); };
    expect(metres({ from: "own", base: "wood", count: 16 })).toBeGreaterThan(metres({ from: "kit", count: 16 }));
    expect(metres({ from: "kit", count: 18 })).toBeLessThan(metres({ from: "kit" }));
    const q = onFabric(thick, { from: "kit", count: 18 }), n = needsOf(q, shoppingList(q)).fabric;
    expect([n.sw, n.sh]).toEqual([pattern.w, pattern.h]);
    expect(n.margin).toBe(5);
    expect(needsOf(onFabric(thick, { from: "own", base: "wood", count: 16 }), shoppingList(onFabric(thick, { from: "own", base: "wood", count: 16 }))).fabric.margin).toBe(0);
  });
});

describe("the diary's status changes (SPEC §15.91)", () => {
  const at = (d: string) => new Date(`${d}T12:00:00`).getTime();
  const p = (o: Partial<Project>): Project => ({ ...newProject(undefined, "Bird", 1), ...o });
  it("moving the day it started moves its start; the day it was finished, its finish", () => {
    const q = p({ status: "done", started: at("2026-12-05"), finished: at("2026-12-08"), events: [{ day: "2026-12-05", status: "active" }, { day: "2026-12-08", status: "done" }] });
    const a = withEvent(q, 0, "2026-11-28");
    expect([a.events, a.started]).toEqual([[{ day: "2026-11-28", status: "active" }, { day: "2026-12-08", status: "done" }], at("2026-11-28")]);
    expect(withEvent(q, 1, "2026-12-07").finished).toBe(at("2026-12-07"));
  });
  it("one a day: moved onto another change's day, the one moved stays; taken out, it's gone", () => {
    const q = p({ status: "paused", events: [{ day: "2026-12-01", status: "kitting" }, { day: "2026-12-03", status: "active" }, { day: "2026-12-06", status: "paused" }] });
    expect(withEvent(q, 0, "2026-12-03").events!.map((e) => [e.day, e.status])).toEqual([["2026-12-03", "kitting"], ["2026-12-06", "paused"]]);
    expect(withEvent(q, 2, null).events!.map((e) => e.status)).toEqual(["kitting", "active"]);
  });
});

describe("the diary's other dates (SPEC §15.91)", () => {
  it("a start or a finish known by its time: put right, nothing else changes", () => {
    const p = { ...newProject(undefined, "Bird", 1), status: "paused" as const, started: 5, events: [{ day: "2026-12-05", status: "paused" as const }] };
    const at = new Date("2026-11-20T12:00:00").getTime();
    expect(withDate(p, "started", "2026-11-20")).toEqual({ ...p, started: at });
    expect(withDate(p, "finished", "2026-11-20").finished).toBe(at);
    // a start taken out; a finish stays (My stats count by it)
    expect(withDate(p, "started", null).started).toBeUndefined();
    expect(withDate({ ...p, finished: 9 }, "finished", null).finished).toBe(9);
  });
});

describe("taking status changes out of the diary (SPEC §15.91)", () => {
  it("any of them, the last too: the status stays; the last *started* gone, the start is gone", () => {
    const q = { ...newProject(undefined, "Bird", 1), status: "active" as const, started: 7, events: [{ day: "2026-12-01", status: "planned" as const }, { day: "2026-12-02", status: "paused" as const }, { day: "2026-12-03", status: "active" as const }] };
    const a = withEvent(withEvent(q, 2, null), 1, null);
    expect([a.status, a.started, a.events]).toEqual(["active", undefined, [{ day: "2026-12-01", status: "planned" }]]);
    expect(withEvent(a, 0, null).events).toBeUndefined();
  });
});

describe("the manufacturer field's choices (SPEC §15.90)", () => {
  it("one's own makers first, the well-known after, none twice", () => {
    const list = makerChoices(["Моя майстерня", "dimensions", undefined, " "]);
    expect(list[0]).toBe("Моя майстерня");
    expect(list.filter((m) => m.toLowerCase() === "dimensions")).toEqual(["dimensions"]);
    expect(list).toEqual(expect.arrayContaining(["Нова Слобода", "Tela Artis", "Затишні Хрестики", "ФрузелОк", "Сузір’я Єдинорога"]));
  });
});
