import { describe, expect, it } from "vitest";
import type { Fabric } from "../fabrics/fabrics";
import type { FabricStash } from "../stash/stash";
import { canBeOverTwo, cutAt, fabricFromPiece, piecesFor, withFabric } from "./fabric";
import { newProject, type FabricNeed } from "./projects";

const fab = (id: string, type: Fabric["type"], count: number): Fabric => ({ id, maker: "Zweigart", line: `${type} ${count}`, type, count, code: "101", colourName: "White", look: null, checked: false });
const AIDA14 = fab("fabric:own-a14", "aida", 14), AIDA18 = fab("fabric:own-a18", "aida", 18), LUGANA = fab("fabric:own-l25", "evenweave", 25), LINEN = fab("fabric:own-n36", "linen", 36);
const FABRICS = new Map([AIDA14, AIDA18, LUGANA, LINEN].map((f) => [f.id, f]));
const fabricOf = (ref: string) => FABRICS.get(ref);
const piece = (id: string, f: Fabric, w: number, h: number): FabricStash => ({ id: `stash:${id}`, what: "fabric", ref: f.id, w, h });
// 100 × 100 stitches at 14 ct: 18.1 cm + 2 × 5
const need = (o: Partial<FabricNeed> = {}): FabricNeed => ({ base: "fabric", count: 14, w: 28.1, h: 28.1, sw: 100, sh: 100, margin: 5, ref: AIDA14.id, name: "Aida", ...o });

describe("the cut at another count", () => {
  it("is smaller on a finer count, the margin kept; a blank has none", () => {
    expect(cutAt(need(), 14)).toEqual({ w: 28.1, h: 28.1 });
    const fine = cutAt(need(), 18);
    expect(fine.w).toBeLessThan(28.1);
    expect(fine.w).toBeCloseTo(100 * (25.4 / 18 / 10) + 10, 1);
    expect(cutAt(need({ base: "wood", count: 16, margin: 0, w: 15.9, h: 15.9, sw: 100, sh: 100 }), 14).w).toBeCloseTo(18.1, 1);
  });
  it("from needs stored before the size was kept: scaled from the cut", () => {
    const old = { base: "fabric" as const, count: 14, w: 28.1, h: 28.1 };
    expect(cutAt(old, 14)).toEqual({ w: 28.1, h: 28.1 });
    expect(cutAt(old, 28).w).toBeCloseTo(9.05 + 10, 0);
  });
});

describe("a piece is its fabric", () => {
  it("carries the fabric and its count; over two halves the count of linen and evenweave, never Aida", () => {
    const p = piece("l", LUGANA, 50, 50);
    expect(fabricFromPiece(p, LUGANA, true)).toMatchObject({ from: "stash", piece: p.id, ref: LUGANA.id, count: 12.5 });
    expect(fabricFromPiece(piece("n", LINEN, 50, 50), LINEN, true).count).toBe(18);
    expect(fabricFromPiece(p, LUGANA, false).count).toBe(25);
    expect(fabricFromPiece(piece("a", AIDA18, 50, 50), AIDA18, true).count).toBe(18);
    expect([canBeOverTwo(AIDA14), canBeOverTwo(LUGANA), canBeOverTwo(fab("x", "linen", 20))]).toEqual([false, true, false]);
  });
  it("a fabric not known keeps the project's", () => {
    const got = fabricFromPiece({ id: "stash:q", ref: "fabric:gone" }, undefined, false, { from: "kit", ref: AIDA14.id, name: "Aida", count: 16, base: undefined });
    expect(got).toEqual({ from: "stash", piece: "stash:q", ref: AIDA14.id, name: "Aida", count: 16 });
  });
});

describe("the pieces a project could take", () => {
  const p = { ...newProject("p", "Bird"), fabric: { from: "stash" as const, ref: AIDA14.id, name: "Aida", count: 14 } };
  it("grouped — its fabric, the same count, the rest —, the smallest that fits first; too small at its own count and others' bookings left out", () => {
    const stash = [piece("big", AIDA14, 60, 60), piece("small", AIDA14, 30, 30), piece("tiny", AIDA14, 10, 10), piece("l", LUGANA, 40, 40), piece("a18", AIDA18, 30, 30), piece("a18tiny", AIDA18, 12, 12), piece("taken", AIDA14, 35, 35), piece("mine", AIDA14, 40, 40)];
    const booked = new Map([["stash:taken", "project:other"], ["stash:mine", p.id]]);
    const r = piecesFor(p, need(), stash, fabricOf, booked);
    expect(r.same.map((x) => x.id)).toEqual(["stash:small", "stash:mine", "stash:big"]);
    // Lugana 25 over two = 12.5 ≠ 14: not the same count
    expect(r.sameCount.map((x) => x.id)).toEqual([]);
    // an 18 ct piece needs a smaller cut at its own count
    expect(r.other.map((x) => x.id)).toEqual(["stash:a18", "stash:l"]);
  });
  it("the same count over two counts as the same count", () => {
    const q = { ...p, fabric: { ...p.fabric, ref: undefined, name: undefined, count: 12.5 } };
    expect(piecesFor(q, need({ count: 12.5, ref: undefined }), [piece("l", LUGANA, 60, 60)], fabricOf, new Map()).sameCount).toHaveLength(1);
  });
});

describe("withFabric", () => {
  const p = { ...newProject("p", "Bird"), needsAt: 5 };
  it("drops needsAt (the needs are worked out again) and keeps the mirror right", () => {
    const a = withFabric(p, { from: "stash", piece: "stash:x", base: "wood", thickness: 2, label: "x", state: "got", ref: AIDA14.id, name: "Aida" });
    expect(a).not.toHaveProperty("needsAt");
    expect(a.fabric).toEqual({ from: "stash", piece: "stash:x", ref: AIDA14.id, name: "Aida" });
    expect(a.sources.fabric).toBe("stash");
  });
  it("own: no piece; kit: no piece, label or state", () => {
    expect(withFabric(p, { from: "own", base: "wood", piece: "stash:x", label: "blank", state: "ordered" }).fabric).toEqual({ from: "own", base: "wood", label: "blank", state: "ordered" });
    const k = withFabric(p, { from: "kit", base: "wood", piece: "stash:x", label: "blank", state: "ordered" });
    expect(k.fabric).toEqual({ from: "kit", base: "wood" });
    expect(k.sources.fabric).toBe("kit");
  });
});
