/*
 * The congratulations' cloth (L14): the picture stitched once more over its own place, cross by cross — a leg, then the
 * other over it, then the square is full. Its squares, threads, order and pace: core/projects/stitchOnce.
 */

import { clothUnder, COLS, ROWS, SAMPLES, sewing, sewOrder, squaresOf } from "@/core/projects/stitchOnce";

/** After the dialog is there; the whole sewing; one cross. */
const DELAY = 260, SEW = 2300, ONE = 150;
/** The cloth, where a picture has no bare square of its own to show. Data, as the picture is: not a theme's colour. */
const LINEN = "#f3eee2", HOLE = "rgba(60,50,30,.09)";

/** The part of the picture that fills 28 × 35 (as `object-fit: cover`). */
function crop(img: HTMLImageElement) {
  const q = Math.min(img.naturalWidth / COLS, img.naturalHeight / ROWS);
  return { q, x: (img.naturalWidth - COLS * q) / 2, y: (img.naturalHeight - ROWS * q) / 2 };
}

/** The picture's squares; null: nothing to sew, or a picture that may not be read. */
function read(img: HTMLImageElement): string[] | null {
  const c = document.createElement("canvas"), w = COLS * SAMPLES, h = ROWS * SAMPLES;
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.fillStyle = LINEN;
  g.fillRect(0, 0, w, h);
  const { q, x, y } = crop(img);
  g.imageSmoothingQuality = "high";
  g.drawImage(img, x, y, COLS * q, ROWS * q, 0, 0, w, h);
  try {
    return squaresOf(g.getImageData(0, 0, w, h).data);
  } catch {
    return null;
  }
}

/**
 * Sews the picture at `src` on `el`, in the diary's days (their crosses); `smooth`: a photo. `onStep` says the share sewn
 * and the day, `onEnd` that there is nothing left (also at once, with nothing to sew). Returns the stop.
 */
export function stitchPicture(el: HTMLCanvasElement, src: string, smooth: boolean, days: readonly number[], onStep: (share: number, day: number) => void, onEnd: () => void): () => void {
  let frame = 0, stopped = false;
  const img = new Image();
  img.onerror = () => !stopped && onEnd();
  img.onload = () => {
    if (stopped) return;
    const rows = read(img), g = el.getContext("2d");
    if (!rows || !g) return onEnd();
    const z = Math.round((el.clientWidth * 2) / COLS) || 14, { q, x: ox, y: oy } = crop(img);
    el.width = COLS * z;
    el.height = ROWS * z;
    g.imageSmoothingEnabled = smooth;
    const order = sewOrder(rows), under = clothUnder(rows), at = sewing(days);
    const piece = (x: number, y: number, toX: number, toY: number) => {
      g.fillStyle = LINEN;
      g.fillRect(toX * z, toY * z, z, z);
      g.drawImage(img, ox + x * q, oy + y * q, q, q, toX * z, toY * z, z, z);
    };
    const bare = (x: number, y: number) => {
      const from = under[y * COLS + x];
      if (from) return piece(from[0], from[1], x, y);
      g.fillStyle = LINEN;
      g.fillRect(x * z, y * z, z, z);
      g.fillStyle = HOLE;
      for (const a of [0.25, 0.75]) for (const b of [0.25, 0.75]) g.fillRect((x + a) * z - 1, (y + b) * z - 1, 2, 2);
    };
    // one leg of a cross, `k` of its way: the picture seen through a slanted stroke
    const leg = (x: number, y: number, up: boolean, k: number) => {
      const wide = z * 0.2 * 0.72, end = z * (0.12 + 0.76 * k), from = up ? z * 0.88 : z * 0.12, to = up ? z - end : end, side = up ? 1 : -1;
      const X = x * z, Y = y * z;
      g.save();
      g.beginPath();
      g.moveTo(X + z * 0.12 - wide, Y + from - wide * side);
      g.lineTo(X + end - wide, Y + to - wide * side);
      g.lineTo(X + end + wide, Y + to + wide * side);
      g.lineTo(X + z * 0.12 + wide, Y + from + wide * side);
      g.closePath();
      g.clip();
      piece(x, y, x, y);
      g.restore();
    };
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (rows[y]![x] === ".") piece(x, y, x, y); else bare(x, y);
    const n = order.length, began = new Float64Array(n), start = performance.now() + DELAY;
    let next = 0, live = 0;
    const tick = (now: number) => {
      const age = now - start, t = Math.min(1, Math.max(0, age / SEW)), { share, day } = at(t);
      const upto = age < 0 ? 0 : Math.ceil(share * n);
      while (next < upto) began[next++] = now;
      for (let i = live; i < next; i++) {
        if (began[i]! < 0) continue;
        const [x, y] = order[i]!, k = (now - began[i]!) / ONE;
        if (k >= 1) {
          piece(x, y, x, y);
          began[i] = -1;
          if (i === live) live++;
        } else {
          bare(x, y);
          leg(x, y, true, Math.min(1, k * 2));
          if (k > 0.5) leg(x, y, false, Math.min(1, k * 2 - 1));
        }
      }
      onStep(share, age < 0 ? 0 : day);
      if (live < n || t < 1) frame = requestAnimationFrame(tick);
      else onEnd();
    };
    tick(performance.now());
  };
  img.src = src;
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
  };
}
