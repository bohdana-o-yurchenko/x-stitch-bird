"use client";

import { useEffect } from "react";
import { useEditor, useEditorState, useKeyNames } from "../hooks/editor";
import { TOURS, type Step } from "./tours";
import { useFirstTours } from "./useFirstTours";
import { useTour } from "./useTour";

/** The tour that's on, if any; also what opens the ones that come by themselves. */
export function useGuide() {
  const ed = useEditor();
  const tour = useEditorState((st) => st.guide);
  useFirstTours(TOURS);
  return { tour, close: () => ed.store.setState({ guide: null }) };
}

/** An editor's tour as it goes: `useTour`, with the menus its steps hold open and this computer's key names. */
export function useGuideTour(steps: Step[], onClose: () => void) {
  const ed = useEditor();
  const keys = useKeyNames();
  const tour = useTour(steps, onClose, { name: "title", intro: steps === TOURS.intro }), { step } = tour;

  // hold the menu open where the step points; let go when the guide closes
  useEffect(() => {
    ed.store.setState({ menuReveal: step.reveal ? { menu: step.menu ?? "pattern", path: step.reveal } : null });
  }, [ed, step]);
  useEffect(() => () => ed.store.setState({ menuReveal: null }), [ed]);

  return { ...tour, keys };
}
