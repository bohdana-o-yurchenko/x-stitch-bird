/** What the keys do in a dropdown, open or closed: which of its options they lead to. */

export interface Pickable {
  label: string;
  disabled?: boolean;
}

/** Letters pressed one after another within this are one word, ms. */
const WORD_MS = 600;
/** As many as PageUp and PageDown go. */
const PAGE = 9;

/** Where a key leads from `at`; one that can't be chosen is passed over. null: not a key of moving. */
export function stepTo(options: readonly Pickable[], at: number, key: string): number | null {
  const can = options.flatMap((o, i) => (o.disabled ? [] : [i]));
  if (!can.length) return null;
  const last = can.length - 1, next = can.findIndex((i) => i > at), before = can.findLastIndex((i) => i < at), here = Math.max(0, can.indexOf(at));
  switch (key) {
    case "ArrowDown": return can[next < 0 ? last : next]!;
    case "ArrowUp": return can[Math.max(0, before)]!;
    case "Home": return can[0]!;
    case "End": return can[last]!;
    case "PageDown": return can[Math.min(last, here + PAGE)]!;
    case "PageUp": return can[Math.max(0, here - PAGE)]!;
    default: return null;
  }
}

/** Typed letters lead to the option that begins with them; one letter again and again goes through all that do. */
export class FirstLetters {
  private word = "";
  private till = 0;
  /** In the middle of a word a space is a letter, not a press. */
  going(now: number) {
    return !!this.word && now < this.till;
  }
  find(options: readonly Pickable[], at: number, letter: string, now: number): number | null {
    this.word = (this.going(now) ? this.word : "") + letter.toLocaleLowerCase();
    this.till = now + WORD_MS;
    const same = [...this.word].every((c) => c === this.word[0]);
    const word = same ? this.word[0]! : this.word, from = same ? at + 1 : Math.max(0, at);
    for (let k = 0; k < options.length; k++) {
      const i = (from + k) % options.length, o = options[i]!;
      if (!o.disabled && o.label.toLocaleLowerCase().startsWith(word)) return i;
    }
    return null;
  }
}
