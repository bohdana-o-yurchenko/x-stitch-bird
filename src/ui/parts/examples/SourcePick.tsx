"use client";

import { useState } from "react";
import { SourcePick } from "../../common/SourcePick";
import { useFormFactor } from "../../hooks/useFormFactor";
import { SampleBoard } from "../StateBoard";

function Live({ own, disabled }: { own?: boolean; disabled?: boolean }) {
  const [from, setFrom] = useState<"kit" | "stash" | "own">("kit");
  const size = useFormFactor() === "laptop" ? "md" : "lg";
  return <SourcePick what="Муліне" value={from} own={own} onChange={setFrom} disabled={disabled} size={size} testId="parts-source" />;
}

export function SourcePickExample() {
  return <SampleBoard items={[{ name: "Floss", draw: <Live /> }, { name: "A base of its own", draw: <Live own /> }, { name: "Disabled", draw: <Live disabled /> }]} />;
}
