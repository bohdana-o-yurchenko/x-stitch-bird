import { COUNT, sewnAt } from "./flock";
import type { ColumnLayout, Elements } from "./layout";
import { smooth } from "./maths";

const percent = (n: number) => `${(n / COUNT) * 100}%`;

/** The page's words round its pictures: when each is seen, and the numbers of the project's line. */
export class Around {
  private seen = new Map<HTMLElement, number>();
  constructor(private readonly el: Elements, private readonly number: (n: number) => string) {}

  /** What stands round the crosses comes when they have come, and goes before them. */
  show(scene: number, way: number) {
    for (const { scene: n, el } of this.el.around) {
      const editor = n === 3, v = n === scene ? 1 - smooth(way / (editor ? 0.34 : 0.22)) : n === scene + 1 ? smooth((way - (editor ? 0.22 : 0.74)) / (editor ? 0.4 : 0.26)) : 0;
      if (this.seen.get(el) === v) continue;
      this.seen.set(el, v);
      el.style.opacity = String(v);
      el.style.display = v > 0 ? "" : "none";
      if (editor) (el.firstElementChild as HTMLElement).style.transform = `translateY(${(1 - v) * 36}px) scale(.8)`;
    }
  }
  /** One column: a text that has been read goes out before the crosses come to its place; the last words come after them. */
  fade(c: ColumnLayout, H: number, scroll: number) {
    const set = (t: HTMLElement, v: number) => {
      const o = Math.round(v * 50) / 50;
      if (this.seen.get(t) === o) return;
      this.seen.set(t, o);
      for (const e of t.children as unknown as HTMLElement[]) if (e.dataset.l !== "host") e.style.opacity = o === 1 ? "" : String(o);
    };
    [this.el.words, ...this.el.blocks].forEach((t, i) => {
      const from = i ? c.starts[i]! + c.hold + H * 0.06 : Math.max(H * 0.36, c.firstHeight - 220);
      set(t, 1 - smooth((scroll - from) / (H * 0.3)));
    });
    set(this.el.end, smooth((scroll - c.last + H * 0.19) / (H * 0.15)));
  }
  /** All as it is without scrolling. */
  rested() {
    this.seen.clear();
    for (const t of [this.el.words, this.el.end, ...this.el.blocks]) for (const e of t.children as unknown as HTMLElement[]) e.style.opacity = "";
  }
  /** The project's own line: how many crosses, today's, how much of it. */
  count(q: number) {
    const n = sewnAt(q), was = sewnAt(0), [done, today, share, before, now] = this.el.counts;
    done!.textContent = this.number(n);
    today!.textContent = this.number(n - was);
    share!.textContent = String(Math.round((n / COUNT) * 100));
    before!.style.width = percent(was);
    now!.style.width = percent(n - was);
  }
  /** Still pictures: everything is there. */
  stand() {
    for (const { el } of this.el.around) el.style.opacity = el.style.display = "";
    const editor = this.el.around.find((o) => o.scene === 3)?.el.firstElementChild as HTMLElement | null;
    if (editor) editor.style.transform = "";
    this.count(0.55);
  }
}
