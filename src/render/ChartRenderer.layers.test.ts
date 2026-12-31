import { beforeAll, describe, expect, it, vi } from "vitest";
import { createPattern } from "@/core/pattern/createPattern";
import { addEntry } from "@/core/pattern/keyEntries";
import { buildPalette } from "@/core/pattern/palette";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import { fakeCanvas, FakePath2D } from "../../tests/support/fakeCanvas";
import { ChartRenderer, type ChartScene, type LayerCanvas } from "./ChartRenderer";
import { defaultCanvasTheme as theme } from "./theme";

beforeAll(() => vi.stubGlobal("Path2D", FakePath2D));

/** Each cached-chart canvas with its own log: what it was drawn from is seen. */
function setup() {
  const p = createPattern(20, 15, "R");
  const cross = addEntry(p, { t: "thread", src: "dmc:310", n: 2, st: "full" }, ALL_SYMBOLS);
  p.layers.stitches.fill(cross, 0, 40);
  let current: ChartScene = {
    pattern: p, palette: buildPalette(p), view: "both", viewport: { zoom: 20, offX: 0, offY: 0 }, mirror: "off", hover: null, pickerHighlight: null, preview: null, partialPreview: null, knotPreview: null, chain: null, hoverPoint: null,
    selection: null, floating: null, marquee: null, eraseHighlight: null, flash: null, underlay: null, underlayFrame: null, underlayHot: null, underlayButtons: [], highlight: null, checks: null, match: null,
  };
  const screen = fakeCanvas();
  const canvas = { getContext: () => screen.g, width: 0, height: 0 } as unknown as HTMLCanvasElement;
  const layers: { canvas: LayerCanvas; c: ReturnType<typeof fakeCanvas> }[] = [];
  const make = (): LayerCanvas => {
    const c = fakeCanvas();
    const layer = { getContext: () => c.g, width: 0, height: 0 };
    layers.push({ canvas: layer, c });
    return layer;
  };
  const r = new ChartRenderer(canvas, theme, () => current, make);
  r.resize(600, 400, 2);
  return {
    r, screen, layers,
    pan: (offX: number) => {
      current = { ...current, viewport: { ...current.viewport, offX } };
      screen.log.length = 0;
      layers.forEach((l) => (l.c.log.length = 0));
      r.draw();
    },
  };
}

describe("panning the cached chart (Safari: a canvas drawn onto itself comes out garbled)", () => {
  it("never draws a cached chart onto itself", () => {
    const t = setup();
    for (const offX of [-10, -20, -35, -20, 0]) {
      t.pan(offX);
      for (const { canvas, c } of t.layers) for (const [source] of c.calls("drawImage")) expect(source).not.toBe(canvas);
    }
  });

  it("moves the chart into the other copy, and the screen shows that one", () => {
    const t = setup();
    t.pan(-10);
    const moved = t.layers.find((l) => l.c.calls("drawImage").length)!;
    expect(moved.c.calls("drawImage")[0]!.slice(1)).toEqual([-20, 0]);
    // the screen is drawn from the copy the chart was just moved into
    expect(t.screen.calls("drawImage")[0]![0]).toBe(moved.canvas);
    t.pan(-20);
    const next = t.layers.find((l) => l.c.calls("drawImage").length)!;
    expect(next).not.toBe(moved);
    expect(next.c.calls("drawImage")[0]![0]).toBe(moved.canvas);
  });

  it("both copies take the canvas's size", () => {
    const t = setup();
    for (const { canvas } of t.layers) expect([canvas.width, canvas.height]).toEqual([1200, 800]);
  });
});

describe("the page's ground shows round the cloth (redesign N3)", () => {
  const R = theme.rulers.size;
  /** The cloth at 20 px a cell: 400 × 300, from the rulers on, moved by `offX`. */
  const onCloth = ([x, , w]: number[], offX: number) => x! >= R + offX - 1 && x! + w! <= R + offX + 401;

  it("paints nothing round the cloth, neither at first nor in the strips panning uncovers", () => {
    const t = setup();
    t.pan(30); // the cloth's left edge, and what is left of it
    for (const offX of [10, -40, 25]) {
      t.pan(offX);
      const rects = t.layers.flatMap((l) => l.c.calls("fillRect")) as number[][];
      expect(rects.length).toBeGreaterThan(0);
      expect(rects.filter((r) => !onCloth(r, offX))).toEqual([]);
      // on the screen itself only the rulers' ticks
      expect((t.screen.calls("fillRect") as number[][]).filter(([, , w, h]) => w! * h! > 5)).toEqual([]);
    }
  });

  it("wipes the screen before each frame, so panning leaves no trail; an area is wiped before it is drawn again", () => {
    const t = setup();
    t.pan(-10);
    const names = t.screen.log.map((l) => l[0]);
    expect(names.indexOf("clearRect")).toBeGreaterThanOrEqual(0);
    expect(names.indexOf("clearRect")).toBeLessThan(names.indexOf("drawImage"));
    expect(t.screen.calls("clearRect")[0]).toEqual([0, 0, 1200, 800]);
    // the strip at the right, uncovered by 10 px: wiped to its edges
    const strip = t.layers.flatMap((l) => l.c.calls("clearRect"));
    expect(strip).toEqual([[590, 0, 10, 400]]);
  });

  it("wipes what is under the rulers and their corner instead of painting it over", () => {
    const t = setup();
    t.pan(-10);
    const [, ...rulers] = t.screen.calls("clearRect");
    expect(rulers).toEqual([[0, 0, 600, R], [0, 0, R, 400], [0, 0, R, R]]);
  });
});
