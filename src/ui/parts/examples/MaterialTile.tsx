"use client";

import { useState, type ComponentProps } from "react";
import { BUILT_IN_SPECIALS } from "@/core/specials/specials";
import { MaterialTile } from "../../common/MaterialTile";
import { SpecialDiagram } from "../../common/SpecialDiagram";
import { Posed, SampleBoard } from "../StateBoard";

const star = BUILT_IN_SPECIALS[0]!;
const tile = (p: Partial<ComponentProps<typeof MaterialTile>> = {}) => <MaterialTile hex="#C72B3B" code="321" title="Red" on={false} onPick={() => {}} {...p} />;
function Live() {
  const [on, setOn] = useState(false);
  return tile({ on, onPick: () => setOn(true), testId: "live-tile", sign: { icon: "alert", label: "Бракує 12 м" } });
}

export function MaterialTileExample() {
  return (
    <SampleBoard items={[
      { name: "Rest", width: 130, draw: tile() },
      { name: "Hover", width: 130, draw: <Posed as={["hover"]}>{tile()}</Posed> },
      { name: "Focus", width: 130, draw: <Posed as={["focus"]}>{tile()}</Posed> },
      { name: "Chosen", width: 130, draw: tile({ on: true }) },
      { name: "In the stash", width: 130, draw: tile({ hex: "#000000", code: "310", title: "Black", sign: { icon: "spool", label: "У запасах: 3 мотки" } }) },
      { name: "Set aside for a project", width: 130, draw: tile({ hex: "#B98A34", round: true, code: "00557", title: "Old Gold", sign: { icon: "check", label: "Вистачає" } }) },
      { name: "On its way", width: 130, draw: tile({ hex: "#06E3E6", code: "3846", title: "Light Bright Turquoise", sign: { icon: "truck", label: "В дорозі" } }) },
      { name: "Missing", width: 130, draw: <Live /> },
      { name: "A fabric", width: 130, draw: tile({ cloth: true, hex: "#C9B699", code: "Belfast 32 ct", title: "53 Raw Linen" }) },
      { name: "Its colour isn’t known", width: 130, draw: tile({ cloth: true, unknown: true, code: "Aida 14 ct", title: "3706" }) },
      { name: "A stitch, one’s own", width: 180, draw: tile({ hex: undefined, picture: <SpecialDiagram w={star.w} h={star.h} lines={star.lines} />, code: "Дуже довга назва власного стібка", title: "2 × 2 клітинки, 6 стібків", tag: { text: "ваш" } }) },
    ]} />
  );
}
