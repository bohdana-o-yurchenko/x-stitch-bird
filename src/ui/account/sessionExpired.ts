"use client";

import { useSyncExternalStore } from "react";

/** The session ended while changes wait on this device (mobile 1.10): the sign-in overlay shows (SessionExpiredHost). */
let expired = false;
const listeners = new Set<() => void>();

export const sessionExpired = () => expired;

export function setSessionExpired(on: boolean) {
  if (on === expired) return;
  expired = on;
  listeners.forEach((l) => l());
}

export function useSessionExpired(): boolean {
  return useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => expired, () => false);
}
