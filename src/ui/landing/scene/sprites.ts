import { clamp, lerp, mix } from "./maths";

/*
 * A cross and a symbol of the key, drawn once in a few sizes and then only copied: the page draws up to 2,975 a frame.
 * Floss is data: DMC 310, 321, 3846, 739.
 */
export const FLOSS = ["#161616", "#c72b3b", "#17b9c4", "#dccfae"] as const;
export const INK = "#26231c";
export const RED = FLOSS[1];
/** On a 44 × 44 cell: a square, a heart, a circle, a diamond. */
const SHAPES = [
  "M14 14h16v16H14z",
  "M22 33C8 24 11 13 17 13c3 0 5 3 5 3s2-3 5-3c6 0 9 11-5 20z",
  "M13 22a9 9 0 1018 0a9 9 0 10-18 0",
  "M22 11l10 11-10 11-10-11z",
];
/** How many steps a cross is sewn in, and the sizes it is kept in. */
const STEPS = 14, SIZES = [9, 16, 28, 48, 84];

type G = CanvasRenderingContext2D;

/** One leg of a cross as far as `k`: two strands on a darker edge. */
function leg(g: G, z: number, up: boolean, k: number, hex: string) {
  if (k <= 0) return;
  const q = z * 0.17, y1 = up ? z - q : q, x2 = lerp(q, z - q, k), y2 = lerp(y1, up ? q : z - q, k), n = z * 0.072, ox = up ? n : -n;
  const strand = (width: number, colour: string, o: number) => {
    g.lineWidth = z * width;
    g.strokeStyle = colour;
    g.beginPath();
    g.moveTo(q + ox * o, y1 + n * o);
    g.lineTo(x2 + ox * o, y2 + n * o);
    g.stroke();
  };
  g.lineCap = "round";
  strand(0.33, mix(hex, "#000000", 0.3), 0);
  strand(0.13, up ? mix(hex, "#000000", 0.08) : hex, 0.9);
  strand(0.13, mix(hex, "#ffffff", up ? 0.08 : 0.17), -0.9);
}

function sheet(n: number, z: number, draw: (g: G, i: number) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = n * z;
  c.height = z;
  const g = c.getContext("2d")!;
  for (let i = 0; i < n; i++) {
    g.save();
    g.translate(i * z, 0);
    g.beginPath();
    g.rect(0, 0, z, z);
    g.clip();
    draw(g, i);
    g.restore();
  }
  return c;
}

const crosses = () => FLOSS.map((hex) => SIZES.map((z) => sheet(STEPS + 1, z, (g, i) => {
  const s = i / STEPS;
  leg(g, z, true, clamp(s * 2), hex);
  leg(g, z, false, clamp(s * 2 - 1), hex);
})));

const symbols = () => FLOSS.map((hex, k) => {
  const shape = new Path2D(SHAPES[k]);
  // in ink on paper; in its own colour on the cloth (the sand a shade darker, to be seen)
  return [INK, k === 3 ? mix(hex, "#000000", 0.24) : hex].map((ink) => SIZES.map((z) => sheet(1, z, (g) => {
    g.scale(z / 44, z / 44);
    g.translate(22, 22);
    g.scale(1.24, 1.24);
    g.translate(-22, k === 1 ? -23 : -22);
    g.fillStyle = ink;
    g.fill(shape);
  })));
});

export interface Sprites {
  /** Draws a cross of floss `c`, sewn as far as `s`, on the unit square round the origin. */
  cross: (g: G, c: number, s: number, size: number) => void;
  /** Its symbol in the same place; `own`: in the floss's colour. */
  symbol: (g: G, c: number, own: boolean, size: number) => void;
  /** A symbol in a box of the page. */
  symbolAt: (g: G, c: number, x: number, y: number, z: number, size: number) => void;
}

let made: Sprites | null = null;
export function sprites(): Sprites {
  if (made) return made;
  const sewn = crosses(), signs = symbols();
  /** The smallest size that is large enough for `d` pixels. */
  const pick = (d: number) => {
    let i = 0;
    while (i < SIZES.length - 1 && SIZES[i]! < d * 0.92) i++;
    return i;
  };
  return (made = {
    cross: (g, c, s, size) => {
      const i = pick(size), z = SIZES[i]!;
      g.drawImage(sewn[c]![i]!, Math.round(s * STEPS) * z, 0, z, z, -0.5, -0.5, 1, 1);
    },
    symbol: (g, c, own, size) => g.drawImage(signs[c]![own ? 1 : 0]![pick(size)]!, -0.5, -0.5, 1, 1),
    symbolAt: (g, c, x, y, z, size) => g.drawImage(signs[c]![0]![pick(size)]!, x, y, z, z),
  });
}
