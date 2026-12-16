import { describe, expect, it } from "vitest";
import { fixtureJson, fixtureText, translateEn } from "../../../tests/support/fixtures";
import { DMC } from "../catalog/catalog";
import { shoppingList } from "../calculator/shopping";
import { findBlends } from "../imageToPattern/findBlends";
import { formatLabel, keyLabelData } from "../labels/keyLabel";
import { LINE_STYLES, symbolText } from "../symbols/lineStyles";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { exportCsv } from "./csv/exportCsv";
import { parsePattern } from "./json/parse";
import { serializePattern } from "./json/serialize";
import { exportOxs } from "./oxs/exportOxs";
import { importOxs } from "./oxs/importOxs";
import { asWrittenBefore, withoutOurs } from "../../../tests/support/oxsExtras";

// Golden outputs recorded from the single-file app (index.html) — tests/fixtures/legacy.
const load1 = () => parsePattern(fixtureJson("1.json"), ALL_SYMBOLS).pattern;

/** OXS import invents random blend/combo/custom ids; rename them by first appearance. */
function normaliseIds(doc: object) {
  const text = JSON.stringify({ ...doc, id: "P" });
  const seen = new Map<string, string>();
  return JSON.parse(text.replace(/(blend|combo|custom):[a-z0-9]+/g, (m, kind) => {
    if (!seen.has(m)) seen.set(m, `${kind}:${seen.size}`);
    return seen.get(m)!;
  }));
}

/**
 * The intended differences: backstitch entries get line styles instead of characters, in key order, and chart
 * symbols are now vector shapes and plain characters (SPEC §2.5), so other symbols are compared separately.
 */
function withLineStyles<T extends object>(doc: T): T {
  let n = 0;
  const d = doc as { pal?: ({ t?: string; sym: string } | null)[] };
  return { ...doc, pal: d.pal?.map((e) => (e?.t === "back" ? { ...e, sym: LINE_STYLES[n++]! } : e && { ...e, sym: "*" })) };
}

/** Today's symbols in a saved pattern: hidden for comparison, after checking each is a known, unique one. */
function anySymbols<T extends object>(doc: T): T {
  const d = doc as { pal?: ({ t?: string; sym: string } | null)[] };
  const syms = (d.pal ?? []).filter((e) => e && e.t !== "back").map((e) => e!.sym);
  expect(syms.every((x) => ALL_SYMBOLS.includes(x))).toBe(true);
  expect(new Set(syms).size).toBe(syms.length);
  return { ...doc, pal: d.pal?.map((e) => (e && e.t !== "back" ? { ...e, sym: "*" } : e)) };
}

/** CSV with the symbol column of stitch rows blanked (backstitch rows keep theirs). */
const csvNoSymbols = (csv: string) => csv.replace(/^"[^"]*",(?!.*backstitch)/gm, '"",');

describe("parity with the single-file app", () => {
  it("re-saves a v3 file unchanged apart from the version", () => {
    expect(anySymbols(serializePattern(load1()))).toEqual(withLineStyles({ ...fixtureJson<object>("legacy/serialize1json.json"), app: "xbird", v: 4 }));
  });

  it("exports the same OXS — what other apps read; this app's own details (SPEC §15.42) aside", () => {
    // the old app's name and version in its file (B68 R4b: this one writes xbird)
    expect(asWrittenBefore(withoutOurs(exportOxs(load1())))).toBe(fixtureText("legacy/oxsFrom1json.oxs"));
  });

  it("imports OXS into the same pattern", () => {
    const { pattern, report } = importOxs(fixtureText("1.oxs"), ALL_SYMBOLS);
    expect(report.simplified).toBe(0);
    expect(normaliseIds(anySymbols(serializePattern(pattern)))).toEqual(normaliseIds(withLineStyles({ ...fixtureJson<object>("legacy/serialize1oxs.json"), app: "xbird", v: 4 })));
  });

  it("reads its own OXS export back as the same pattern — key, symbols and all; only the id is new (SPEC §15.42)", () => {
    const original = load1();
    const { pattern } = importOxs(exportOxs(original), ALL_SYMBOLS);
    expect(pattern.id).not.toBe(original.id);
    // the key entries the chart doesn't use aren't in an OXS
    const used = new Set([...original.layers.stitches, ...original.layers.beads, ...original.layers.segments.map((s) => s.k), ...original.layers.knots.map((k) => k.k)]);
    expect(pattern.key.filter(Boolean)).toEqual(original.key.filter((e, i) => e && used.has(i)));
    // the colours they're made of (blends, floss + bead, one's own) — those the chart uses
    const srcs = new Set(original.key.filter((e, i) => e && used.has(i)).map((e) => e!.src));
    const only = <T,>(m: Record<string, T>) => Object.fromEntries(Object.entries(m).filter(([id]) => srcs.has(id)));
    const chart = (p: typeof original) => ({ w: p.w, h: p.h, name: p.name, count: p.count, fabric: p.fabric, meta: p.meta, customs: only(p.customs), blends: only(p.blends), combos: only(p.combos) });
    expect(chart(pattern)).toEqual(chart(original));
    // every cell holds the same entry (stitches and beads)
    const cells = (p: typeof original, layer: "stitches" | "beads") => Array.from(p.layers[layer], (k) => (k ? p.key[k] : null));
    expect(cells(pattern, "stitches")).toEqual(cells(original, "stitches"));
    expect(cells(pattern, "beads")).toEqual(cells(original, "beads"));
  });

  // the shopping list itself is worked out anew (SPEC §15.67): only what's bought, and its order, stay
  it("buys the same threads and beads", () => {
    const p = load1(), list = shoppingList(p);
    const legacy = fixtureJson<{ threads: { id: string }[]; beads: { id: string }[] }>("legacy/shopping1json.json");
    expect(list.threads.map((l) => l.item.id)).toEqual(legacy.threads.map((l) => l.id));
    expect(list.beads.map((l) => l.item.id)).toEqual(legacy.beads.map((l) => l.id));
  });

  it("labels key entries the same way", () => {
    const p = load1();
    const labels = p.key.map((e) => (e ? formatLabel(keyLabelData(p, e), translateEn) : null));
    expect(labels).toEqual(fixtureJson("legacy/labels1json.json"));
  });

  it("writes the same CSV key", () => {
    const p = load1();
    // what to buy is worked out anew (SPEC §15.67): the key before it is compared
    const key = (csv: string) => csv.slice(0, csv.indexOf('"To buy"'));
    const csv = exportCsv(p, shoppingList(p), translateEn);
    const legacy = fixtureText("legacy/csvFrom1json.csv")
      .replace('"●","DMC 310","Black · 1 strand · backstitch"', `"${symbolText(LINE_STYLES[0]!)}","DMC 310","Black · 1 strand · backstitch"`)
      .replace('"■","DMC 310","Black · 2 strands · backstitch"', `"${symbolText(LINE_STYLES[1]!)}","DMC 310","Black · 2 strands · backstitch"`);
    expect(csvNoSymbols(key(csv))).toBe(csvNoSymbols(key(legacy)));
    // the one addition: a last line naming the app
    expect(csv.endsWith('\n\n"Generated by пташечка · https://www.x-stitch-bird.app/en · Glory to Ukraine 🇺🇦"')).toBe(true);
  });

  it("suggests the same blends", () => {
    expect(findBlends("#3A8F8F", DMC).map((s) => ({ a: s.a.code, b: s.b.code, d: +s.deltaE.toFixed(4) }))).toEqual(fixtureJson("legacy/findBlendsTeal.json"));
  });
});
