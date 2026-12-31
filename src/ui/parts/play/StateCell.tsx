"use client";

import { StateCell, type StateKind } from "../../common/StateCell";
import { choice, definePlay, text, width } from "./play";

export const StateCellPlay = definePlay({
  knobs: { kind: choice<StateKind>({ ok: 1, way: 1, miss: 1, free: 1, listed: 1 }, "ok"), text: text("є в запасі"), title: text(), width: width(200) },
  draw: ({ kind, text, title }) => <StateCell kind={kind} title={title || undefined}>{text}</StateCell>,
});
