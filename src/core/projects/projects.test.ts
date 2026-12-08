import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shoppingList } from "../calculator/shopping";
import { parsePattern } from "../formats/json/parse";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { cleanProject, makerChoices, needsOf, newProject, onFabric, withDate, withEvent, type Project } from "./projects";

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
    const fabric = { ref: "fabric:dmc-aida-18/White", name: "DMC Aida 18 ct · White", count: 18 };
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
    const wood = onFabric(withRef, { base: "wood", count: 16 });
    expect([wood.base, wood.count, wood.fabricRef]).toEqual(["wood", 16, undefined]);
    expect(needsOf(wood, shoppingList(wood)).fabric).toMatchObject({ base: "wood", count: 16 });
    const any = onFabric(withRef, { count: 18 });
    expect([any.base, any.count, any.fabricRef]).toEqual(["fabric", 18, undefined]);
    expect(withRef.fabricRef).toBeDefined();
  });

  it("a base of its own is kept as stored; a blank never keeps a fabric's name", () => {
    for (const fabric of [{ base: "plastic" as const, count: 7 }, { base: "wood" as const, count: 14 }, { count: 16 }]) {
      const p = { ...newProject(undefined, "Bird"), fabric };
      expect(cleanProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
    }
    expect(cleanProject({ ...newProject(undefined, "Bird"), fabric: { base: "wood", count: 14, ref: "fabric:own-abcd", name: "Mine" } })!.fabric).toEqual({ base: "wood", count: 14 });
    expect(cleanProject({ ...newProject(undefined, "Bird"), fabric: { base: "stone", count: 14, ref: 5 } })).not.toHaveProperty("fabric");
  });

  it("its file and fabric are kept only when well-formed", () => {
    const file = { id: `img:${"a".repeat(32)}`, name: "bird.oxs", size: 1200, w: 60, h: 40 }, fabric = { ref: "fabric:own-abcd", name: "Mine", count: 16 };
    const p = { ...newProject(undefined, "Bird"), file, fabric };
    expect(cleanProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
    for (const bad of [{ ...file, id: "img:x" }, { ...file, size: -1 }, { ...file, name: " " }, "x"]) expect(cleanProject({ ...p, file: bad })).not.toHaveProperty("file");
    for (const bad of [{ ...fabric, ref: "dmc:310" }, { ...fabric, count: 0 }, 5]) expect(cleanProject({ ...p, fabric: bad })).not.toHaveProperty("fabric");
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
