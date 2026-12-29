"use client";

import { useState, type ComponentProps } from "react";
import { NO_LOCKS } from "@/core/pattern/uses";
import { BUILT_IN_PRESETS, type PatternUses } from "@/core/presets/presets";
import { NewPatternView } from "../../dialogs/NewPatternView";
import { InEditor } from "../InEditor";
import { definePlay, flag, number, Opener, text } from "./play";

interface Shown { name: string; w: number; h: number; ct: number; keepKey: boolean; signedIn: boolean; likeOffered: boolean }

function Dialog({ name, w, h, ct, keepKey, signedIn, likeOffered, onClose }: Shown & { onClose: () => void }) {
  const [o, set] = useState({ name, w, h, keepKey });
  const [uses, setUses] = useState<PatternUses>(BUILT_IN_PRESETS.simple);
  const none = () => {};
  const vm = {
    o, set, uses, setUses, mine: [], setMine: none, saved: none, likeOffered, picked: "simple", pick: none,
    choices: { threads: ["DMC", "Anchor"], beads: ["Mill Hill"] }, locks: NO_LOCKS, ct, create: onClose, signedIn, onClose,
  } as unknown as ComponentProps<typeof NewPatternView>;
  return <NewPatternView {...vm} />;
}

export const NewPatternPlay = definePlay({
  knobs: {
    name: text("Новий дизайн"),
    w: number(100, { min: 1, max: 1000 }),
    h: number(100, { min: 1, max: 1000 }),
    ct: number(14, { min: 6, max: 40 }),
    keepKey: flag(),
    signedIn: flag(true),
    likeOffered: flag(true),
  },
  draw: (v) => <InEditor><Opener>{(close) => <Dialog {...v} onClose={close} />}</Opener></InEditor>,
});
