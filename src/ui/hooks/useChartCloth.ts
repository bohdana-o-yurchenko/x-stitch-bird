"use client";

import { useSyncExternalStore } from "react";
import { chartCloth, watchLook } from "@/platform/themeColours";

/** The cloth of a chart without a colour of its own, as a colour a canvas takes; another one when the look changes. */
export const useChartCloth = (): string => useSyncExternalStore(watchLook, chartCloth, () => "");
