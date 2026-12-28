// `nameOf` and `lineOf` of syncLines.ts: what a sync problem is called and how it's said.
import { describe, expect, it } from "vitest";
import { formatMoment } from "../kit/format";
import { lineOf, nameOf } from "./syncLines";

type Engine = Parameters<typeof nameOf>[0];
type T = Parameters<typeof nameOf>[1];
type Problem = Parameters<typeof nameOf>[2];

/** Says the key and what it was given. */
const t = ((key: string, values?: Record<string, string>) => (values ? `${key} ${JSON.stringify(values)}` : key)) as unknown as T;
const engine = (items: Record<string, unknown> = {}) => ({ get: (kind: string, id: string) => items[`${kind}/${id}`], deviceName: (by: string) => (by === "c1" ? "iPhone" : null) }) as unknown as Engine;
const problem = (kind: string, id: string, o: { notice?: unknown; args?: unknown[]; error?: string } = {}) =>
  ({ entry: { kind, id, args: o.args ?? [] }, error: o.error ?? "conflict", notice: o.notice, at: 0 }) as unknown as Problem;

describe("what a problem is about", () => {
  it("a thing's name; a colour's brand and number; one's own fabric by its maker", () => {
    expect(nameOf(engine({ "project/p": { name: "Storks" } }), t, problem("project", "p"))).toBe('named {"name":"Storks"}');
    expect(nameOf(engine({ "floss/f": { name: "Old black", brand: "DMC", code: "310-old" } }), t, problem("floss", "f"))).toBe("DMC 310-old");
    expect(nameOf(engine({ "fabric/f": { maker: "Zweigart", line: "Aida", colourName: "Moss" } }), t, problem("fabric", "f"))).toBe("Zweigart Aida Moss");
  });

  it("a day of progress: its project and date", () => {
    expect(nameOf(engine({ "progress/x": { project: "project:p", day: "2026-12-01" }, "project/project:p": { name: "Storks" } }), t, problem("progress", "x"))).toBe('named {"name":"Storks"} · 2026-12-01');
    expect(nameOf(engine(), t, problem("progress", "progress:p:2026-12-02"))).toBe("kinds.progress · 2026-12-02");
  });

  it("stash, want and note with nothing kept: the colour from the id", () => {
    expect(nameOf(engine(), t, problem("stash", "stash:dmc:310"))).toBe("DMC 310");
    expect(nameOf(engine(), t, problem("want", "want:bead:00123@x"))).toBe("Mill Hill 00123");
    expect(nameOf(engine(), t, problem("note", "note:fabric:zweigart-1/2"))).toBe("fabric:zweigart-1/2");
  });

  it("the notice's copy comes before what's here; else what was typed; else the kind", () => {
    expect(nameOf(engine({ "project/p": { name: "Here" } }), t, problem("project", "p", { notice: { kind: "overridden", theirs: { name: "Theirs" } } }))).toBe('named {"name":"Theirs"}');
    expect(nameOf(engine(), t, problem("project", "p", { notice: { kind: "deletedElsewhere", ours: { name: "Ours" } } }))).toBe('named {"name":"Ours"}');
    expect(nameOf(engine(), t, problem("project", "p", { args: [{ id: "p", name: "Typed" }] }))).toBe('named {"name":"Typed"}');
    expect(nameOf(engine(), t, problem("tips", "tips"))).toBe("kinds.tips");
  });
});

describe("how it's said", () => {
  // (its values in others' values: only the name in quotes, so that they can be read)
  const t = ((key: string, values?: Record<string, string>) => (key === "named" ? `«${values!.name}»` : key.startsWith("thing.") ? `${key.slice(6)} ${values!.what}` : values ? `${key} ${JSON.stringify(values)}` : key)) as unknown as T;
  const items = engine({ "project/p": { name: "Storks" } });
  const when = (at: number) => `at ${at}`;
  const said = (notice?: unknown) => lineOf(items, t, problem("project", "p", { notice }), when);

  it("no notice, or a clamped one: what and why, no button", () => {
    expect(said()).toEqual({ text: 'problemLine {"what":"project «Storks»","why":"errors.conflict"}' });
    expect(said({ kind: "clamped" })).toEqual({ text: 'problemLine {"what":"project «Storks»","why":"errors.conflict"}' });
  });

  it("a notice names the other device and offers its answer", () => {
    expect(said({ kind: "deletedElsewhere", by: "c9" })).toEqual({ text: 'deletedElsewhere {"what":"«Storks»","device":"anotherDevice"}', action: "restore" });
    expect(said({ kind: "deletedChanged", by: "c1" })).toEqual({ text: 'deletedChanged {"what":"«Storks»","device":"iPhone"}', action: "undoDelete" });
  });

  it("a conflict names both sides by device and time; a time not known isn't said (redesign L9)", () => {
    const text = 'overridden {"what":"«Storks»","device":"iPhone"}', now = 'conflict {"what":"«Storks»"}';
    expect(said({ kind: "overridden", by: "c1", at: 5, mineAt: 7 })).toEqual({ text, action: 'takeFrom {"device":"iPhone","time":"at 5"}', keep: 'keepThis {"time":"at 7"}', now });
    expect(said({ kind: "overridden", by: "c1" })).toEqual({ text, action: 'takeFrom {"device":"iPhone","time":"none"}', keep: 'keepThis {"time":"none"}', now });
    expect(said({ kind: "overridden", by: "c9" }).action).toBe('takeFrom {"device":"fromAnotherDevice","time":"none"}');
  });

  it("on a button the device goes without its browser", () => {
    const e = { ...items, deviceName: () => "Android · Chrome" } as unknown as Engine;
    expect(lineOf(e, t, problem("project", "p", { notice: { kind: "overridden", by: "c1" } }), when)).toMatchObject({ text: 'overridden {"what":"«Storks»","device":"Android, Chrome"}', action: 'takeFrom {"device":"Android","time":"none"}' });
  });

  it("a moment: today its time, else the day with it", () => {
    const now = new Date(2026, 11, 26, 15, 0).getTime();
    expect(formatMoment(new Date(2026, 11, 26, 14, 20).getTime(), now, "uk")).toBe("14:20");
    expect(formatMoment(new Date(2026, 11, 25, 13, 52).getTime(), now, "en")).toBe("25 Dec, 13:52");
    expect(formatMoment(new Date(2025, 11, 25, 13, 52).getTime(), now, "en")).toBe("25 Dec 2025, 13:52");
  });
});
