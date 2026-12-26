"use client";

import { createContext, useContext } from "react";

/** The few words the parts say themselves, the same everywhere: the app gives them once (common/KitWords). */
export interface KitTexts {
  /** ✕ of a dialog, a sheet, a toast. */
  close: string;
}
export const KitTextsContext = createContext<KitTexts>({ close: "Close" });
export const useKitTexts = () => useContext(KitTextsContext);
