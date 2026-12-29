"use client";

import { InEditor } from "../InEditor";
import { KeySample } from "../keySample";
import { SampleBoard } from "../StateBoard";

/** The key form in the side panel. The colour list under the lines is the app's own (`ColourPicker`), not drawn here. */
export function KeyFormExample() {
  return (
    <InEditor><SampleBoard items={[
      { name: "A cross stitch", width: 360, draw: <KeySample /> },
      { name: "A blend of two", width: 360, draw: <KeySample blend /> },
      { name: "Already in the key", width: 360, draw: <KeySample repeats="◆ DMC 310" /> },
    ]} /></InEditor>
  );
}
