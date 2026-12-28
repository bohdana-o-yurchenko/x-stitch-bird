/*
 * The rain of a finished project (L14), drawn here: no library. Paper is first thrown up from behind the dialog, then
 * falls over the whole window, near pieces large and fast, far ones small; a few of the near ones pass in front. The
 * seal's tick, drawn as the rain begins.
 */

import { calm } from "../kit";

/* the eight colours of the paper, each with its darker back (data, not a theme's) */
const PAPER = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee5f99", "#8a63d2", "#17b9c4", "#e5484d"].map(
  (h) => [h, `#${[1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.8).toString(16).padStart(2, "0")).join("")}`] as const,
);
const by = (a: number, b: number) => a + (b - a) * Math.random();

/** Over the whole window until the last piece has left it (8–9 s); `card` hides what is behind it. Returns the stop. */
export function confetti(el: HTMLCanvasElement, card: Element | null, low: boolean): () => void {
  const g = calm() ? null : el.getContext("2d");
  if (!g) return () => {};
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  el.width = w * dpr;
  el.height = h * dpr;
  g.scale(dpr, dpr);
  g.lineCap = "round";
  const count = Math.round(480 * Math.max(0.46, Math.min(1.5, (w * h) / 1.5e6)));
  const bits = Array.from({ length: count }, (_, i) => {
    const up = i < count * 0.3, side = i % 2 ? 1 : -1, z = 0.45 + 0.55 * Math.sqrt(Math.random()), k = Math.random();
    return {
      z, colour: PAPER[i % PAPER.length]!, kind: k < 0.56 ? "square" : k < 0.78 ? "dot" : "ribbon", a: by(12, 20) * z, b: by(19, 32) * z,
      x: up ? w / 2 + side * (low ? by(20, w * 0.46) : by(120, 270)) : by(-40, w + 40), y: up ? h * (low ? 0.3 : 0.56) : -40,
      vx: up ? side * by(40, low ? 260 : 900) : by(-30, 30), vy: up ? -by(low ? 300 : 700, low ? 1000 : 1750) : by(120, 260),
      fall: by(250, 360) * (0.45 + 0.55 * z), sway: by(18, 60), swing: by(1.6, 3.4), phase: by(0, 6.28), turn: by(0, 6.28), spin: by(-2.4, 2.4), flip: by(0, 6.28), flips: by(4, 9),
      wait: up ? by(0, 0.12) : 0.25 + 2.6 * Math.random() ** 1.3, near: !up && z > (low ? 0.72 : 0.95),
    };
  });
  type Bit = (typeof bits)[number];

  const draw = (b: Bit) => {
    g.save();
    g.translate(b.x, b.y);
    g.rotate(b.turn);
    if (b.kind === "ribbon") {
      const steps = 12, length = b.b * 2.2, wave = b.a * 0.44;
      const point = (q: number) => [Math.sin(q * 9 + b.flip * 0.7) * wave, (q - 0.5) * length] as const;
      g.lineWidth = b.a * 0.4;
      // its two sides: the back under, the face over every other length
      for (const back of [1, 0] as const) {
        g.strokeStyle = b.colour[back];
        g.beginPath();
        for (let i = 0; i < steps; i++) {
          if (!back && i % 2) continue;
          g.moveTo(...point(i / steps));
          g.lineTo(...point((i + 1) / steps));
        }
        g.stroke();
      }
    } else {
      const c = Math.cos(b.flip);
      g.transform(1, Math.sin(b.flip) * 0.22, 0, Math.abs(c) < 0.06 ? 0.06 : c, 0, 0);
      g.fillStyle = b.colour[c < 0 ? 1 : 0];
      g.beginPath();
      if (b.kind === "dot") g.arc(0, 0, b.a * 0.56, 0, 6.29);
      else g.roundRect(-b.a / 2, -b.b / 2, b.a, b.b, 2);
      g.fill();
    }
    g.restore();
  };

  let was = performance.now(), time = 0, frame = 0;
  const tick = (now: number) => {
    const dt = Math.max(0, Math.min(0.04, (now - was) / 1000));
    was = now;
    time += dt;
    let left = 0;
    g.clearRect(0, 0, w, h);
    const behind: Bit[] = [], front: Bit[] = [];
    for (const b of bits) {
      if (time < b.wait) {
        left++;
        continue;
      }
      if (b.y > h + 50) continue;
      left++;
      b.vy += (b.fall - b.vy) * 2.1 * dt;
      b.vx *= Math.exp(-1.7 * dt);
      b.phase += b.swing * dt;
      b.x += (b.vx + Math.cos(b.phase) * b.sway) * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
      b.flip += b.flips * dt;
      (b.near ? front : behind).push(b);
    }
    // the far ones pass behind the dialog: not drawn over it
    g.save();
    const box = card?.getBoundingClientRect();
    if (box) {
      g.beginPath();
      g.rect(0, 0, w, h);
      g.roundRect(box.left, box.top, box.width, box.height, 16);
      g.clip("evenodd");
    }
    behind.forEach(draw);
    g.restore();
    front.forEach(draw);
    if (left) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

/** The tick in the seal drawn from its start, 320 ms. Returns the stop (the tick whole again). */
export function drawTick(seal: Element): () => void {
  const path = calm() ? null : seal.querySelector("path");
  if (!path) return () => {};
  const whole = () => {
    path.removeAttribute("pathLength");
    path.style.strokeDasharray = path.style.strokeDashoffset = "";
  };
  path.setAttribute("pathLength", "1");
  path.style.strokeDasharray = "1 1";
  path.style.strokeDashoffset = "1";
  const start = performance.now() + 90;
  let frame = 0;
  const tick = (now: number) => {
    const k = Math.min(1, Math.max(0, (now - start) / 320));
    path.style.strokeDashoffset = String((1 - k) ** 3);
    if (k < 1) frame = requestAnimationFrame(tick);
    else whole();
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    whole();
  };
}
