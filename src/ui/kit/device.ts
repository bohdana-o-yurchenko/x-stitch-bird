"use client";

import { useSyncExternalStore } from "react";

export type Device = "phone" | "tablet" | "laptop";

/** The device class, as the page has it: `<html data-form>`, set before the first paint (core/nav/formFactor). */
export const device = (): Device => (typeof document === "undefined" ? undefined : (document.documentElement.dataset.form as Device | undefined)) ?? "laptop";

function watch(changed: () => void) {
  const seen = new MutationObserver(changed);
  seen.observe(document.documentElement, { attributes: true, attributeFilter: ["data-form"] });
  return () => seen.disconnect();
}

/** So that a part changes its shape by itself: a menu, a pop-up and a dialog open as a sheet on touch. */
export const useDevice = (): Device => useSyncExternalStore(watch, device, () => "laptop");
