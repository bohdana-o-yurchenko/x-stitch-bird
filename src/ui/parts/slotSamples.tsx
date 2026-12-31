import type { PaletteSlot } from "@/core/pattern/palette";
import { defaultCanvasTheme } from "@/render/theme";
import { KeyIconView } from "../common/KeyIcon";

export const slot = (o: Partial<PaletteSlot>): PaletteSlot => ({ hex: "#466A8E", ink: "#fff", sym: "sym:circle", t: "thread", st: "full", n: 2, ...o });
export const icon = (s: PaletteSlot, size: number) => <KeyIconView slot={s} size={size} view={s.t === "combo" ? "color" : "both"} theme={defaultCanvasTheme} fabric="#F7F4EC" />;
/** A colour's sample in a row of the key. */
export const keySample = (hex: string, sym: string, ink = "#fff") => icon(slot({ hex, sym, ink }), 36);
