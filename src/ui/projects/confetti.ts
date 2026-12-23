/* The confetti of a finished project (SPEC §15.91), drawn here: no library. */

const COLOURS = ["#c0392b", "#e67e22", "#f1c40f", "#2f8a52", "#2980b9", "#8e44ad", "#e84393", "#f5f0e6"];

/** Confetti over the whole window for a few seconds; the stop it returns ends it early. */
export function confetti(el: HTMLCanvasElement): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const ctx = el.getContext("2d");
  if (!ctx) return () => {};
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  el.width = w * dpr;
  el.height = h * dpr;
  ctx.scale(dpr, dpr);
  // two bursts from the lower corners, towards the middle
  const bits = Array.from({ length: 160 }, (_, i) => {
    const left = i % 2 === 0, angle = (left ? -60 : -120) * (Math.PI / 180) + (Math.random() - 0.5) * 0.9, speed = 9 + Math.random() * 9;
    return {
      x: left ? w * 0.08 : w * 0.92, y: h * 0.95, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 6, turn: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.3, flip: Math.random() * Math.PI,
      colour: COLOURS[i % COLOURS.length]!, round: Math.random() < 0.3,
    };
  });
  const start = performance.now(), length = 4200;
  let frame = 0;
  const tick = (now: number) => {
    const age = now - start;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = age > length - 900 ? Math.max(0, (length - age) / 900) : 1;
    for (const b of bits) {
      b.vy += 0.28;
      b.vx *= 0.985;
      b.vy *= 0.985;
      b.x += b.vx;
      b.y += b.vy;
      b.turn += b.spin;
      b.flip += 0.12;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.turn);
      ctx.scale(1, Math.cos(b.flip));
      ctx.fillStyle = b.colour;
      if (b.round) {
        ctx.beginPath();
        ctx.arc(0, 0, b.size / 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
      ctx.restore();
    }
    if (age < length) frame = requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, w, h);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
