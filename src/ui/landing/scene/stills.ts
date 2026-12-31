import type { FirstScreen } from "../firstScreen";
import type { ColumnLayout } from "./layout";
import type { Painter, View } from "./painter";

/** How far each picture is when it stands still: autofill at work, the stork half sewn. */
const DONE = [0, 0, 0.4, 0, 0, 0, 0.55, 0, 0];
/** Wide: what each picture takes, from left to right, on a screen 1440 wide. */
const ACROSS = [[0, 0], [560, 1440], [560, 1440], [480, 1110], [20, 640], [570, 1400], [40, 740], [570, 1400]] as const;

/** Every part's picture, finished, where it belongs on the page; `edge`: where the first one's paper ends. */
export function paintStills(into: HTMLElement, painter: Painter, s: FirstScreen, column: ColumnLayout | null, last: number, px: number, edge: number) {
  const st = painter.scenes, held = st.vh, out: HTMLCanvasElement[] = [];
  const add = (scene: number, top: number, view: View, k: number) => {
    const c = document.createElement("canvas");
    c.width = Math.round(view.w * k);
    c.height = Math.round(view.h * k);
    Object.assign(c.style, { position: "absolute", left: `${view.x}px`, top: `${top}px`, width: `${view.w}px`, height: `${view.h}px` });
    painter.paint(c.getContext("2d")!, k, { scene, way: 0, q: scene ? DONE[scene]! : edge }, view);
    out.push(c);
  };
  if (column) for (let i = 1; i < 9; i++) add(i, i === 8 ? last : column.pictures[i]!, { x: 0, y: 0, w: s.pw, h: i === 8 ? column.fin : held }, px);
  else for (let i = 0; i < 9; i++) {
    const own = i === 0 || i === 8, [a, b] = ACROSS[i] ?? [0, 0];
    const from = own ? 0 : i === 2 ? st.x(2, 590) - 60 : st.x(i, a), to = own || i === 2 ? s.pw : st.x(i, b);
    // the first and the last screen are as tall as they are, the parts between as one of them
    if (own) st.vh = i ? s.fin : s.hh;
    st.forget();
    add(i, i === 0 ? 0 : i === 8 ? last : s.hh + (i - 1) * s.sec, { x: from, y: 0, w: to - from, h: own ? st.vh : s.sec, edge: i === 2 ? 36 : 0 }, own ? px : Math.min(px, 1.8));
    st.vh = held;
  }
  st.forget();
  into.replaceChildren(...out);
}
