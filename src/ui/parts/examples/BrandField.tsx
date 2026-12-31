"use client";

import { useEffect, useRef, useState } from "react";
import { BrandField } from "../../common/BrandField";
import { Frame, SampleBoard } from "../StateBoard";

const BRANDS = ["DMC", "Anchor", "Madeira", "Dimensions", "Avrora", "CXC", "Kreinik", "Моя пряжа"];

function Brand({ start = "", placeholder, what, brands = BRANDS, size, ...rest }: { start?: string; placeholder?: string; what?: "maker" | "series" | "rename"; brands?: string[]; size?: "lg"; invalid?: boolean; testId?: string }) {
  const [value, setValue] = useState(start);
  return <BrandField {...rest} what={what} size={size} brands={brands} value={value} onChange={setValue} label="Бренд" placeholder={placeholder} />;
}

/** Held open: pressed (all of them), or typed in (what fits). */
function Open({ typed, height = 210, ...rest }: { typed?: string; height?: number } & Parameters<typeof Brand>[0]) {
  return <Frame height={height}><Pressed typed={typed}><Brand {...rest} /></Pressed></Frame>;
}
function Pressed({ typed, children }: { typed?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const input = box.current!.querySelector("input")!;
    if (typed === undefined) return input.click();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, typed);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, [typed]);
  return <div ref={box} style={{ padding: 8 }}>{children}</div>;
}

export function BrandFieldExample() {
  return (
    <SampleBoard items={[
      { name: "Empty", width: 240, draw: <Brand placeholder="напр. Weeks Dye Works" testId="live-brand" /> },
      { name: "Chosen", width: 240, draw: <Brand start="DMC" /> },
      { name: "Not chosen", width: 240, draw: <Brand placeholder="напр. Weeks Dye Works" invalid /> },
      { name: "Open: all of them", width: 256, draw: <Open start="Anchor" height={330} /> },
      { name: "Typing: what fits, then the new one", width: 256, draw: <Open typed="Моя пр" /> },
      { name: "Nothing fits: only the new one", width: 256, draw: <Open typed="Weeks Dye Works" /> },
      { name: "A manufacturer", width: 256, draw: <Open what="maker" brands={["VDV", "Dimensions", "Чарівна Мить"]} typed="Dim" /> },
      { name: "Renaming a brand", width: 256, draw: <Open what="rename" typed="Моя вовна" /> },
      { name: "Touch", width: 256, draw: <Open size="lg" typed="Моя пр" /> },
    ]} />
  );
}
