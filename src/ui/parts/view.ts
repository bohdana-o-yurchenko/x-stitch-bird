import { DEFAULT_LOOK, LOOKS, type Look } from "@/core/looks";
import { ORDER } from "./groups";

/** What /dev/parts shows. */
export interface PartsView {
  look: Look;
  touch: boolean;
  /** The one that is open. */
  part: string;
  /** Only the parts, without the switches: the frame for touch, and the tests. */
  bare: boolean;
  /** The playgrounds, also when bare (the frame for touch). */
  play: boolean;
}

/** From its address (`?look=550-dark&touch=1&part=Button&bare=1&play=1`); what isn't known is as by default, the first part too. */
export function readView({ look, touch, part, bare, play }: Record<string, string | string[] | undefined>): PartsView {
  return { look: LOOKS.find((l) => l === look) ?? DEFAULT_LOOK, touch: touch === "1", part: ORDER.find((n) => n === part) ?? ORDER[0]!, bare: bare === "1", play: play === "1" };
}

export const viewAddress = ({ look, touch, part, bare, play }: PartsView) =>
  `?${new URLSearchParams({ look, part, ...(touch ? { touch: "1" } : {}), ...(bare ? { bare: "1" } : {}), ...(play ? { play: "1" } : {}) })}`;
