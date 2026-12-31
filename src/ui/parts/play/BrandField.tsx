"use client";

import { BrandField } from "../../common/BrandField";
import { choice, definePlay, flag, number, text, width } from "./play";

const BRANDS = ["DMC", "Anchor", "Madeira", "Dimensions", "Avrora", "CXC", "Kreinik", "Моя пряжа"];

export const BrandFieldPlay = definePlay({
  height: 160,
  knobs: {
    value: text("DMC"),
    label: text("Бренд"),
    placeholder: text("напр. Weeks Dye Works"),
    what: choice<"line" | "brand" | "maker" | "series" | "rename">({ line: 1, brand: 1, maker: 1, series: 1, rename: 1 }, "brand"),
    brands: number(8, { max: 8 }),
    size: choice<"sm" | "md" | "lg">({ sm: 1, md: 1, lg: 1 }, "md"),
    invalid: flag(),
    required: flag(),
    width: width(240),
  },
  draw: ({ brands, ...v }, set) => <BrandField {...v} brands={BRANDS.slice(0, brands)} onChange={(value) => set({ value })} />,
});
