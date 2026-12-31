"use client";

import { useState, type ComponentProps } from "react";
import { NO_LOCKS } from "@/core/pattern/uses";
import { BUILT_IN_PRESETS, type PatternUses } from "@/core/presets/presets";
import { NewPatternView } from "../../dialogs/NewPatternView";
import { InEditor } from "../InEditor";
import { Frame, SampleBoard } from "../StateBoard";

const none = () => {};

function Sample({ signedIn }: { signedIn: boolean }) {
  const [o, set] = useState({ name: "Новий дизайн", w: 100, h: 100, keepKey: false });
  const [uses, setUses] = useState<PatternUses>(BUILT_IN_PRESETS.simple);
  const vm = {
    o, set, uses, setUses, mine: [], setMine: none, saved: none, likeOffered: true, picked: "simple", pick: none,
    choices: { threads: ["DMC", "Anchor"], beads: ["Mill Hill"] }, locks: NO_LOCKS, ct: 14, create: none, signedIn, onClose: none,
  } as unknown as ComponentProps<typeof NewPatternView>;
  return <NewPatternView {...vm} />;
}

export function NewPatternExample() {
  return (
    <InEditor><SampleBoard items={[
      { name: "A new design", width: 880, draw: <Frame height={760} dim><Sample signedIn /></Frame> },
      { name: "Signed out", width: 880, draw: <Frame height={820} dim><Sample signedIn={false} /></Frame> },
    ]} /></InEditor>
  );
}
