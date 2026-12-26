"use client";

import { Logo } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function LogoExample() {
  return (
    <SampleBoard items={[
      { name: "From 40", draw: <Logo size={168} /> },
      { name: "56", draw: <Logo size={56} /> },
      { name: "20 to 39: the header", draw: <Logo size={32} /> },
      { name: "Under 20: a browser tab", draw: <Logo size={16} /> },
    ]} />
  );
}
