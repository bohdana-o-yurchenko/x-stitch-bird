import { describe, expect, it } from "vitest";
import { translateEn } from "../../../tests/support/fixtures";
import { brandCode, byHue, byNumber, DMC, libraryColor, matchesQuery, ORGANIZER } from "../catalog/catalog";
import { customColor } from "../pattern/resolve";
import { createPattern } from "../pattern/createPattern";
import type { KeyEntry } from "../pattern/types";
import { formatLabel, keyLabelData, keyRowLabels } from "./keyLabel";

const p = createPattern(2, 2);
p.blends["blend:a"] = { parts: [{ id: "dmc:310", n: 1 }, { id: "dmc:321", n: 2 }] };
p.combos["combo:a"] = { thread: "dmc:310", bead: "bead:00557" };
p.customs["custom:x"] = { id: "custom:x", kind: "thread", brand: "Anchor", code: "403", name: "Night", hex: "#000000" };
const label = (e: Omit<KeyEntry, "sym">) => formatLabel(keyLabelData(p, { ...e, sym: "A" }), translateEn);

describe("key labels (SPEC §3.4)", () => {
  it("names every kind of entry", () => {
    expect(label({ t: "thread", src: "dmc:310", n: 2, st: "full" })).toEqual({ title: "DMC 310", sub: "Black · 2 strands · cross" });
    expect(label({ t: "thread", src: "dmc:310", n: 1, st: "halfb" }).sub).toBe("Black · 1 strand · half cross ╲");
    expect(label({ t: "thread", src: "blend:a", n: null, st: "full" })).toEqual({ title: "Blend 310+321", sub: "1× DMC 310 + 2× DMC 321 · cross" });
    expect(label({ t: "back", src: "dmc:310", n: 1 }).sub).toBe("Black · 1 strand · backstitch");
    expect(label({ t: "knot", src: "dmc:310", n: 2 }).sub).toBe("Black · 2 strands · French knot");
    expect(label({ t: "bead", src: "bead:00557" })).toEqual({ title: "MH 00557", sub: "Old Gold · bead (Glass Seed)" });
    expect(label({ t: "combo", src: "combo:a", n: 2, st: "half" })).toEqual({ title: "DMC 310 + MH 00557", sub: "2 strands · half cross ╱ · with Old Gold bead" });
    expect(label({ t: "thread", src: "custom:x", n: 2, st: "full" }).title).toBe("Anchor 403");
  });

  it("shows “?” for a colour that no longer exists", () => {
    expect(label({ t: "thread", src: "dmc:nope", n: 2, st: "full" })).toEqual({ title: "?", sub: "? · 2 strands" });
  });
});

describe("the key's rows (SPEC §7.1)", () => {
  const rows = (...entries: Omit<KeyEntry, "sym">[]) => {
    const q = { ...p, key: [null, ...entries.map((e) => ({ ...e, sym: "A" }))] };
    const label = keyRowLabels(q, translateEn);
    return (grouped: boolean) => entries.map((_, i) => label(i + 1, grouped));
  };
  const full = { t: "thread", src: "dmc:310", n: 2, st: "full" } as const, half = { ...full, st: "half" } as const, back = { t: "back", src: "dmc:310", n: 1 } as const;

  it("not grouped, each says its type, apart from the strands and the name", () => {
    expect(rows(full, back)(false)).toEqual([
      { title: "DMC 310", type: "cross", strands: "2 strands", name: "Black" },
      { title: "DMC 310", type: "backstitch", strands: "1 strand", name: "Black" },
    ]);
  });

  it("a key of one type never says it", () => {
    expect(rows(full, { ...full, src: "dmc:321" })(false).map((r) => r.type)).toEqual(["", ""]);
    expect(rows(half, half)(true).map((r) => r.type)).toEqual(["", ""]);
  });

  it("grouped, only what the heading doesn't say", () => {
    const special = { t: "special", src: "dmc:310", n: 2, special: "rhodes" } as const, knot = { t: "knot", src: "dmc:310", n: 2 } as const;
    const key = rows(full, half, back, { t: "bead", src: "bead:00557" }, knot, { ...knot, wraps: 2 }, special);
    expect(key(true).map((r) => r.type)).toEqual(["", "half cross ╱", "", "", "", "French knot, 2 wraps", expect.stringMatching(/rhodes/i)]);
    expect(key(false).every((r) => r.type)).toBe(true);
  });

  it("floss + bead keeps its bead as the name", () => {
    expect(rows(full, { t: "combo", src: "combo:a", n: 2, st: "half" })(true)[1]).toEqual({ title: "DMC 310 + MH 00557", type: "half cross ╱", strands: "2 strands", name: "with Old Gold bead" });
  });
});

describe("numbered organizer labels (SPEC §15.52)", () => {
  const o = createPattern(2, 2);
  const own = (id: string, kind: "thread" | "bead", code: string) => (o.customs[id] = { id, kind, brand: ORGANIZER, code, name: "", hex: "#336699" });
  own("custom:f1", "thread", "1");
  own("custom:f2", "thread", "2");
  own("custom:b1", "bead", "1");
  o.blends["blend:ff"] = { parts: [{ id: "custom:f1", n: 1 }, { id: "custom:f2", n: 1 }] };
  o.combos["combo:fb"] = { thread: "custom:f1", bead: "custom:b1" };
  const lab = (e: Omit<KeyEntry, "sym">) => formatLabel(keyLabelData(o, { ...e, sym: "A" }), translateEn).title;

  it("prefixes only beads with Bead", () => {
    expect(lab({ t: "combo", src: "combo:fb", n: 2, st: "full" })).toBe("1 + Bead 1");
    expect(lab({ t: "thread", src: "blend:ff", n: null, st: "full" })).toBe("1+2");
  });

  it("shows a single floss as a bare number and a bead as Bead N", () => {
    expect(lab({ t: "thread", src: "custom:f2", n: 2, st: "full" })).toBe("2");
    expect(lab({ t: "bead", src: "custom:b1" })).toBe("Bead 1");
  });
});

describe("thread and bead catalogue", () => {
  it("prints brand and code the way stitchers write them", () => {
    expect(brandCode(libraryColor("dmc:310"))).toBe("DMC 310");
    expect(brandCode(libraryColor("bead:00557"))).toBe("MH 00557");
    expect(brandCode(customColor({ id: "custom:1", kind: "thread", brand: "", code: "77", name: "x", hex: "#111111" }))).toBe("77");
    expect(brandCode(undefined)).toBe("?");
  });

  it("searches by code prefix, name, a bead's DMC equivalent and series", () => {
    const black = libraryColor("dmc:310")!, bead = libraryColor("bead:00557")!;
    expect(matchesQuery(black, "")).toBe(true);
    expect(matchesQuery(black, "31")).toBe(true);
    expect(matchesQuery(black, "10")).toBe(false); // prefix, not substring
    expect(matchesQuery(black, " BLA ")).toBe(true);
    expect(matchesQuery(bead, `dmc ${bead.dmc}`)).toBe(true);
    expect(matchesQuery(bead, "glass seed")).toBe(true);
    expect(matchesQuery(bead, "zzz")).toBe(false);
  });

  it("sorts DMC first by number, or everything by hue", () => {
    const custom = customColor({ id: "custom:1", kind: "thread", brand: "Anchor", code: "1", name: "x", hex: "#ff0000" });
    expect([custom, DMC[1]!, DMC[0]!].sort(byNumber)).toEqual([DMC[0], DMC[1], custom]);
    const sorted = [...DMC.slice(0, 20)].sort(byHue);
    expect(sorted.every((e, i) => !i || sorted[i - 1]!.hue <= e.hue)).toBe(true);
  });
});
