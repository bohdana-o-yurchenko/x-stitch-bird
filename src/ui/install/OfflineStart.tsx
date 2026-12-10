"use client";

import { useEffect } from "react";
import { startOffline } from "./offline";

/** The service workers (B68 step C), started on every page — the app can be installed from any of them. */
export function OfflineStart() {
  useEffect(() => startOffline(), []);
  return null;
}
