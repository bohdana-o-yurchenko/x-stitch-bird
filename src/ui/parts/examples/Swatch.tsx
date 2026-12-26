"use client";

import { Swatch } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function SwatchExample() {
  return (
    <SampleBoard items={[
      { name: "30: lists", draw: <Swatch hex="#C72B3B" label="DMC 321" /> },
      { name: "Small, 18", draw: <Swatch hex="#C72B3B" size="sm" /> },
      { name: "Large, 44", draw: <Swatch hex="#C72B3B" size="lg" /> },
      { name: "A row", draw: <Swatch hex="#C72B3B" size="row" /> },
      { name: "A row, bead", draw: <Swatch hex="#EFE6D0" size="row" round /> },
      { name: "Bead", draw: <Swatch hex="#EFE6D0" round /> },
      { name: "Cloth", draw: <Swatch hex="#F0E6CF" size="row" cloth /> },
      { name: "Black", draw: <Swatch hex="#000000" /> },
      { name: "White", draw: <Swatch hex="#ffffff" /> },
      { name: "Unknown", draw: <Swatch unknown label="Колір невідомий" /> },
    ]} />
  );
}
