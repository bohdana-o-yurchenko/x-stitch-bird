"use client";

import type { ComponentProps } from "react";
import { Modal } from "./Modal";

/**
 * A bottom sheet (mobile plan 2.4): filters, actions, a short form — as wide as the screen, rising from the bottom;
 * `full` fills the height (a long form). The one dialog in its phone shape: same props, same buttons (touch-sized),
 * Android back closes it. On a laptop it is the usual dialog.
 */
export function Sheet(props: Omit<ComponentProps<typeof Modal>, "sheet">) {
  return <Modal {...props} sheet />;
}
