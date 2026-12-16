import { describe, expect, it } from "vitest";
import type { Plan } from "../projects/plan";
import type { StashItem } from "./stash";
import { colourOrderRows, colourStocks, fabricOrderRows, fabricStocks } from "./views";
import { shopCount } from "./shop";

const look = () => ({ brand: "DMC" });
const line = (ref: string, want: number) => ({ need: { ref }, want, would: false });
const plan = (projects: object[]) => ({ projects }) as unknown as Plan;
const project = (name: string, status: string, threads: object[], fabric: object | null = null) => ({ project: { id: name, name, status }, threads, beads: [], fabric });

describe("colour stocks and order rows", () => {
  const items: StashItem[] = [
    { id: "stash:dmc:433", what: "thread", ref: "dmc:433", skeins: 0, metres: 4 },
    { id: "stash:dmc:666", what: "thread", ref: "dmc:666", skeins: 0, metres: 0, ordered: { skeins: 2 } },
  ];
  const p = plan([project("Fox", "active", [line("dmc:433", 12), line("dmc:666", 14)]), project("Dream", "wish", [line("dmc:433", 50)])]);
  const stocks = colourStocks("thread", p, items, look);
  it("counts the queue's needs, not a wished-for one's", () => expect(stocks.get("dmc:433")).toMatchObject({ have: 4, need: 12, projects: ["Fox"] }));
  it("lists what's short, on the list and on its way", () => {
    const wants = new Map([["want:dmc:310", { id: "want:dmc:310", what: "thread" as const, ref: "dmc:310", unit: "skeins" as const, n: 3, at: 1 }]]);
    const rows = colourOrderRows("thread", ["dmc:310", "dmc:433", "dmc:666"], stocks, wants, look);
    expect(rows.map((r) => [r.section, r.ref, r.n])).toEqual([["todo", "dmc:310", 3], ["todo", "dmc:433", 1], ["way", "dmc:666", 0]]);
    expect(rows[0]!.byHand).toBe(true);
  });
});

describe("fabric stocks", () => {
  const need = (id: string, w: number) => project(id, "active", [], { source: "stash", need: { ref: "aida", w, h: w }, piece: null });
  const items: StashItem[] = [{ id: "stash:a", what: "fabric", ref: "aida", w: 30, h: 30 }, { id: "stash:b", what: "fabric", ref: "aida", w: 50, h: 55, ordered: true }];
  const stocks = fabricStocks(plan([need("Fox", 45), need("Owl", 45)]), items);
  it("gives a fitting piece to each need, a small one covers none", () => expect(stocks.get("aida")).toMatchObject({ have: 0, coming: 1, need: 2, small: true }));
  it("lists the lacking one and what's coming", () => expect(fabricOrderRows(["aida"], stocks, null).map((r) => r.section)).toEqual(["todo", "way"]));
});

describe("shop units", () => {
  it("rounds up to what's sold", () => {
    expect(shopCount("skeins", 9, { brand: "DMC" })).toBe(2);
    expect(shopCount("packs", 220, { brand: "Mill Hill", pack: 500 })).toBe(1);
    expect(shopCount("loose", 41, undefined)).toBe(50);
  });
});
