"use client";

import { Bird, type LargeBird, type SmallBird } from "../../kit";
import { choice, definePlay, number } from "./play";

export const BirdPlay = definePlay({
  height: 320,
  knobs: {
    size: choice<"sm" | "md">({ sm: 1, md: 1 }, "md"),
    kind: choice<LargeBird>({ empty: 1, noMatch: 1, offline: 1, failed: 1, gone: 1, done: 1, choose: 1, signIn: 1, mail: 1, laptop: 1, gift: 1 }, "empty"),
    small: choice<SmallBird>({ empty: 1, noMatch: 1, offline: 1, failed: 1, gone: 1, done: 1, choose: 1, signIn: 1 }, "empty"),
    cross: number(0, { min: 0, max: 6, step: 1 }),
  },
  draw: ({ size, kind, small, cross }) => size === "sm" ? <Bird size="sm" kind={small} cross={cross || undefined} /> : <Bird kind={kind} cross={cross || undefined} />,
});
