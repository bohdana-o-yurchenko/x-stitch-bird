"use client";

import { createContext, useContext } from "react";

/**
 * Where what floats is drawn: <body>. /dev/parts gives a frame of its own instead, to show dialogs, sheets and menus side
 * by side: there they are only looked at, so none takes Escape or a place in the history.
 */
export const FloatHost = createContext<HTMLElement | null>(null);
export const useFloatHost = () => useContext(FloatHost);
