"use client";

import { AccountPanel } from "../../account/AccountPanel";
import { definePlay, text } from "./play";

export const AccountPanelPlay = definePlay({
  height: 460,
  contain: true,
  knobs: { email: text("oksana@example.com"), name: text("Оксана"), since: text("14 березня 2026") },
  draw: ({ email, name, since }) => <div style={{ height: 420, display: "flex" }}><AccountPanel email={email} name={name || undefined} since={since || null} /></div>,
});
