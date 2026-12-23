"use client";

import { GuideTourView } from "./GuideTourView";
import { TOURS, type Step } from "./tours";
import { useGuide, useGuideTour } from "./useGuide";

/** Hosts the tours: the intro on the first visit or from the menu, a feature tip once its feature is on screen. */
export function Guide() {
  const { tour, close } = useGuide();
  if (!tour || !TOURS[tour]) return null;
  return <GuideTour key={tour} steps={TOURS[tour]} onClose={close} />;
}

function GuideTour({ steps, onClose }: { steps: Step[]; onClose: () => void }) {
  const vm = useGuideTour(steps, onClose);
  return <GuideTourView {...vm} />;
}
