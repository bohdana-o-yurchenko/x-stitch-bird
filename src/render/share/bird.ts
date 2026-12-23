/* The bird on the picture to share (SPEC §15.76). */

/** The app's bird (src/app/icon.svg), `size` px square, its top left at x, y. */
export function bird(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  g.save();
  g.translate(x, y);
  g.scale(size / 512, size / 512);
  g.fillStyle = "#1F3F7A";
  g.fill(new Path2D("M370 250 C420 262 470 284 504 312 C470 330 420 336 376 334 Z"));
  g.fillStyle = "#1F2A44";
  g.fill(new Path2D("M62 196 L12 218 L66 234 Z"));
  g.save();
  g.beginPath();
  g.arc(232, 268, 180, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = "#2F5BA8";
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#FFC21A";
  g.beginPath();
  g.ellipse(200, 372, 200, 150, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#1F3F7A";
  g.beginPath();
  g.ellipse(350, 300, 120, 72, (50 * Math.PI) / 180, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#1F2A44";
  g.beginPath();
  g.arc(176, 146, 128, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#FFFFFF";
  g.beginPath();
  g.ellipse(176, 222, 54, 32, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = "#FFFFFF";
  g.beginPath();
  g.arc(138, 168, 14, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
