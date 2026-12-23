import { describe, expect, it } from "vitest";
import { datesOk, projectFrom, typedNeeds, type NewProjectAnswers } from "./create";
import { emptyNeeds } from "./projects";

const NOW = new Date("2026-05-10T15:00:00").getTime();
const noon = (day: string) => new Date(`${day}T12:00:00`).getTime();
const kit = { fabric: "kit", floss: "kit", beads: "kit" } as const;
const answers = (a: Partial<NewProjectAnswers> = {}): NewProjectAnswers => ({
  name: "Owl", sources: kit, status: "wish", maker: "", manual: true, image: null, stitches: "", from: "", to: "2026-05-10", imported: null, ...a,
});

describe("a new project", () => {
  it("takes the typed name, else the design's or the file's", () => {
    expect(projectFrom(answers({ name: "  Barn owl " }), NOW).name).toBe("Barn owl");
    expect(projectFrom(answers({ name: " ", fallbackName: "Wren " }), NOW).name).toBe("Wren");
    expect(projectFrom(answers({ name: "" }), NOW).name).toBe("");
  });

  it("wished for: no rank, no days", () => {
    const p = projectFrom(answers({ patternId: "bird" }), NOW);
    expect(p).toMatchObject({ patternId: "bird", status: "wish", created: NOW, fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" } });
    expect(p.rank).toBeUndefined();
    expect(p.started).toBeUndefined();
    expect(p.events).toBeUndefined();
  });

  it("keeps the crosses, the maker and the photo — crosses and photo only without a design", () => {
    const typed = answers({ status: "planned", stitches: "4 100", maker: " Panna ", image: "img:1" });
    expect(projectFrom(typed, NOW)).toMatchObject({ rank: NOW, stitches: 4100, maker: "Panna", image: "img:1" });
    const designed = projectFrom({ ...typed, manual: false }, NOW);
    expect(designed.stitches).toBeUndefined();
    expect(designed.image).toBeUndefined();
  });

  it("stitching starts today unless said; paused says when it was put down", () => {
    expect(projectFrom(answers({ status: "active" }), NOW)).toMatchObject({ started: noon("2026-05-10"), events: [{ day: "2026-05-10", status: "active" }] });
    expect(projectFrom(answers({ status: "paused", from: "2026-04-01" }), NOW).events).toEqual([{ day: "2026-04-01", status: "active" }, { day: "2026-05-10", status: "paused" }]);
  });

  it("finished: the days given, today when the end is left, no start when unknown", () => {
    const p = projectFrom(answers({ status: "done", to: "" }), NOW);
    expect(p.started).toBeUndefined();
    expect(p.finished).toBe(noon("2026-05-10"));
    expect(p.events).toEqual([{ day: "2026-05-10", status: "done" }]);
    expect(projectFrom(answers({ status: "done", from: "2026-01-02", to: "2026-03-04" }), NOW)).toMatchObject({ started: noon("2026-01-02"), finished: noon("2026-03-04") });
  });

  it("takes a progress file's first and last days over the dates", () => {
    const imported = { app: "xrestyky" as const, name: "Owl", stitched: 3, backstitches: 0, days: [{ day: "2026-02-01", stitches: 1 }, { day: "2026-02-09", stitches: 2 }] };
    expect(projectFrom(answers({ status: "done", from: "2025-01-01", imported }), NOW)).toMatchObject({ started: noon("2026-02-01"), finished: noon("2026-02-09") });
  });

  it("asks of the stash only what comes from it", () => {
    const needs = { ...emptyNeeds(), threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 3 }], fabric: { base: "fabric" as const, count: 16, w: 30, h: 40 } };
    expect(typedNeeds(needs, kit)).toMatchObject({ threads: [], beads: [], fabric: { count: 16, w: 0, h: 0 }, manual: true });
    expect(typedNeeds(needs, kit, 18).fabric.count).toBe(18);
    expect(typedNeeds(needs, { fabric: "stash", floss: "stash", beads: "kit" })).toMatchObject({ threads: needs.threads, fabric: needs.fabric });
  });

  it("finished needs its day, not before the start", () => {
    expect(datesOk("wish", false, "", "")).toBe(true);
    expect(datesOk("active", false, "2026-01-01", "")).toBe(true);
    expect(datesOk("done", false, "", "")).toBe(false);
    expect(datesOk("done", false, "2026-03-01", "2026-02-01")).toBe(false);
    expect(datesOk("done", false, "2026-02-01", "2026-02-01")).toBe(true);
    expect(datesOk("done", true, "", "")).toBe(true);
  });
});
