import { Swatch, type PickRow } from "../kit";

/** The rows of the PickList example and its playground. */
const colour = (code: string, title: string, hex: string, more?: Partial<PickRow>): PickRow => ({ id: code, code, title, sample: <Swatch hex={hex} />, ...more });
const cloth = (code: string, sub: string, hex: string): PickRow => ({ id: code, code, sub, sample: <Swatch size="row" cloth hex={hex} /> });
export const COLOURS = [colour("321", "Red", "#C72B3B", { note: "2 мотки" }), colour("3846", "Light Bright Turquoise", "#06E3E6"), colour("310", "Black", "#000000"), colour("936", "Avocado Green Very Dark", "#4C5826")];
export const CLOSE = [colour("Anchor 9046", "Christmas Red", "#C41E3A", { level: 3, levelLabel: "Дуже близький", note: "вільно 16 м", strong: true }), colour("CXC 321", "Red", "#C62C3C", { level: 3, levelLabel: "Дуже близький", note: "купити" }), colour("DMC 304", "Red Medium", "#BF2A38", { level: 2, levelLabel: "Близький", note: "вільно 4 м", strong: true })];
export const FABRICS = [cloth("DMC Aida 14 ct, 712 Cream", "Аїда", "#FFFDF4"), cloth("Zweigart Aida 14 ct, White", "Аїда", "#FBFBF8"), cloth("Zweigart Lugana 25 ct, 101 Antique White", "Рівномірка", "#F3EDDD")];
