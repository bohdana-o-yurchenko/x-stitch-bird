"use client";

import { PlanCard } from "../../account/PlanCard";
import { choice, definePlay, flag, width } from "./play";

export const PlanCardPlay = definePlay({
  height: 360,
  knobs: { plan: choice<"free" | "pro">({ free: 1, pro: 1 }, "free"), yours: flag(true), soon: flag(), width: width(400) },
  draw: (v) => <PlanCard {...v} />,
});
