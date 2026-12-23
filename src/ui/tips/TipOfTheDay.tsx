"use client";

import { TipCardView } from "./TipCardView";
import { useTipCard, useTipOfTheDay } from "./useTipOfTheDay";

/**
 * Tip of the day (SPEC §15.60): once a day, when the editor is calm, a small card in the corner — a shortcut for
 * something, or where a feature is — picked from what this person hasn't used yet (core/tips). ‹ › browse the
 * others, "Show me" points at the place, "Read more" opens its help question. Also from ☰ ▸ Tip of the day.
 */
export function TipOfTheDay() {
  const { open, close } = useTipOfTheDay();
  if (!open) return null;
  return <TipCard key={open} auto={open === "auto"} onClose={close} />;
}

function TipCard({ auto, onClose }: { auto: boolean; onClose: () => void }) {
  const vm = useTipCard(auto, onClose);
  return <TipCardView {...vm} />;
}
