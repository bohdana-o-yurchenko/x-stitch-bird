/**
 * The app's ten looks (SPEC §15.18): light or dark, and one of five floss colours. A look is only its colours
 * (src/app/globals.css); floss, fabric and the chart never change with it.
 */
export const COLOURS = ["937", "797", "550", "3350", "900"] as const;
export const SHADES = ["light", "dark"] as const;

export type LookColour = (typeof COLOURS)[number];
export type Shade = (typeof SHADES)[number];
export type Look = `${LookColour}-${Shade}`;

/** Nothing chosen yet. It has no `data-theme` on <html>. */
export const DEFAULT_LOOK: Look = "937-light";
/** Its page colour (--bg), for what is drawn before any CSS: the installed app's window. */
export const DEFAULT_GROUND = "#f6f9ec";

export const LOOKS: readonly Look[] = SHADES.flatMap((s) => COLOURS.map((c): Look => `${c}-${s}`));

export const lookColour = (look: Look) => look.split("-")[0] as LookColour;
export const lookShade = (look: Look) => look.split("-")[1] as Shade;
/** The same colour, light. */
export const lightOf = (look: Look): Look => `${lookColour(look)}-light`;

/**
 * The look from what this browser stores: `chosen` (the key `look`), else the theme of a version before the ten looks
 * (`old`, the key `theme`). Two keys, because a tab of the old version still open writes "terracotta" over any value
 * of `theme` it doesn't know. Self-contained (no names from outside): it's also in the inline boot script, as its source.
 */
export function readLook(chosen: string | null, old: string | null): Look {
  if (chosen && /^(937|797|550|3350|900)-(light|dark)$/.test(chosen)) return chosen as Look;
  switch (old) {
    case "terracotta": return "900-light";
    case "royal": return "797-light";
    case "rose": return "3350-light";
    case "dark": return "550-dark";
    case "black": return "797-dark";
    default: return "937-light"; // "olive", and nothing stored
  }
}
