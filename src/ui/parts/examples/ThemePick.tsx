"use client";

import { useState } from "react";
import { lookShade, type Look } from "@/core/looks";
import { useFormFactor } from "../../hooks/useFormFactor";
import { ThemePick } from "../../theme/ThemePick";
import { SampleBoard } from "../StateBoard";

function Pick({ start }: { start: Look }) {
  const [look, setLook] = useState<Look>(start);
  const size = useFormFactor() === "laptop" ? "md" : "lg";
  // as in a menu: on the ground of what floats; the page keeps its own look
  return <div data-testid={`live-${lookShade(start)}`} data-look={look} style={{ padding: 16, background: "var(--float)", borderRadius: "var(--radius-float)" }}><ThemePick look={look} onPick={setLook} size={size} /></div>;
}

export function ThemePickExample() {
  return <SampleBoard items={[{ name: "Light", width: 340, draw: <Pick start="937-light" /> }, { name: "Dark", width: 340, draw: <Pick start="550-dark" /> }]} />;
}
