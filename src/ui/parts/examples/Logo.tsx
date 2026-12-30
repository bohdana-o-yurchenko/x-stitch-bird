"use client";

import { Logo } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function LogoExample() {
  return (
    <SampleBoard items={[
      { name: "From 64", draw: <Logo size={168} /> },
      { name: "64", draw: <Logo size={64} /> },
      { name: "24 to 63", draw: <Logo size={48} /> },
      { name: "The header", draw: <Logo size={32} /> },
      { name: "Under 24: a browser tab", draw: <Logo size={16} /> },
    ]} />
  );
}
