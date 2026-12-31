/*
 * The size of the landing's first screen, known before the first paint: the same sum runs as a script in the page's
 * markup (FIRST_SCREEN_SCRIPT) and in the page itself (scene/layout.ts). Both functions are written into the script as
 * they are, so they use nothing from outside themselves.
 */

export interface FirstScreen {
  /** One column: phones, upright tablets, narrow windows. */
  one: boolean;
  /** …a phone on its side: the text beside the picture. */
  side: boolean;
  small: boolean;
  /** Nothing is held in place: every part has a still picture of its own. */
  still: boolean;
  /** …and nothing moves at all. */
  quiet: boolean;
  /** A window much taller than wide: all at once, as on the canvas. */
  whole: boolean;
  touch: boolean;
  zoom: number;
  /** The page's width and height in its own pixels, and what stands at each side of its 1440. */
  pw: number;
  vh: number;
  dx: number;
  /** The first screen's height, and how large its chart is. */
  hh: number;
  f: number;
  /** From one part to the next, and the last screen. */
  sec: number;
  fin: number;
  /** One column: the margin, the column. */
  m: number;
  col: number;
  vars: Record<string, string>;
}

/** By the window: its width and height, a finger, less motion asked for. */
export function firstScreen(w: number, h: number, touch: boolean, calm: boolean): FirstScreen {
  const px = (n: number) => n + "px";
  if (w < 1000 || (w < 1200 && h > w * 1.05)) {
    const H = Math.min(1500, h), side = H < 520 && w > H * 1.3, quiet = calm || h > w * 2.7, small = w < 620;
    const m = small ? (w < 380 ? 20 : 24) : 48, col = side ? Math.round(w * 0.43) - m : w - m * 2;
    const h1 = side ? Math.min(col * 0.145, H * 0.115) : Math.min(w * 0.135, H * 0.078, 104);
    const h2 = side ? 32 : Math.max(H < 600 ? 28 : 31, Math.min(54, w * 0.092));
    const text = side ? (H < 400 ? 15 : 16) : small ? (H < 600 ? 16 : 17) : 19;
    return {
      one: true, side, small, quiet, still: quiet || H < 520, whole: false, touch, zoom: 1, pw: w, vh: H, dx: 0, hh: H, f: 1, sec: H, fin: H, m, col,
      vars: { pw: px(w), dx: "0px", hh: px(H), vh: px(H), ch: px(H), f: "1", uz: "1", ks: "1", m: px(m), col: px(col), h1: px(h1), h2: px(h2), tp: px(text), cf: px(small || side ? 13 : 16) },
    };
  }
  // always the whole first screen, headline to buttons: the page is scaled by the width, or by the height of a short window
  const whole = h / w > 1.7, still = whole || calm, z = Math.max(0.69, Math.min(1.5, w / 1440, whole ? 9 : Math.max(0.8, h / 700))), zoom = Math.abs(z - 1) < 0.005 ? 1 : z;
  const pw = Math.max(1440, Math.floor(w / z)), dx = (pw - 1440) / 2, vh = whole ? 900 : Math.round(Math.max(700, h / z)), hh = Math.min(1062, vh), f = ((hh - 72) / 985) * (touch ? 0.86 : 1);
  const sec = still ? Math.max(860, Math.min(vh, 940)) : Math.round(vh * 1.32), fin = still ? Math.min(vh, 940) : vh, last = still ? hh + 7 * sec : 8 * sec;
  const ks = Math.max(0.74, Math.min((still ? sec : vh) / 900, 1.12, 1 + dx / 420));
  return {
    one: false, side: false, small: false, quiet: calm, still, whole, touch, zoom, pw, vh, dx, hh, f, sec, fin, m: 48, col: 0,
    vars: {
      pw: px(pw), dx: px(dx), hh: px(hh), vh: px(vh), ch: px(vh), f: String(f), uz: String(Math.max(1, 1 / z)), ks: String(ks), sec: px(sec), t0: px(still ? hh - sec / 2 : vh / 2),
      last: px(last), fin: px(fin), tall: px(last + fin), trk: px(last + fin),
    },
  };
}

/** Writes it on the page: its sizes, and which of its looks it has. */
export function showFirstScreen(root: HTMLElement, s: FirstScreen) {
  for (const name in s.vars) root.style.setProperty("--" + name, s.vars[name]!);
  root.style.zoom = s.zoom === 1 ? "" : String(s.zoom);
  root.toggleAttribute("data-one", s.one);
  root.toggleAttribute("data-side", s.side);
  root.toggleAttribute("data-live", !s.still);
  root.toggleAttribute("data-touch", s.touch);
}

/** The first child of the page it sizes, which is itself the only child of what scrolls. */
export const FIRST_SCREEN_SCRIPT = `try{var r=document.currentScript.parentElement,p=r.parentElement;(${showFirstScreen.toString()})(r,(${firstScreen.toString()})(p.clientWidth,p.clientHeight,matchMedia("(pointer: coarse)").matches,matchMedia("(prefers-reduced-motion: reduce)").matches))}catch(e){}`;
