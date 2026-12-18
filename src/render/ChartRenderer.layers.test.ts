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
