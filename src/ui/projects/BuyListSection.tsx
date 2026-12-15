"use client";

import type { ReactNode } from "react";
import type { Plan, ProjectPlan, ToBuy } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import { AllSetView } from "./AllSetView";
import { BuyListsView } from "./BuyListsView";
import { BuyToolsView } from "./BuyToolsView";
import { ExtraBuyButtons, ExtraBuyMenu } from "./Extras";
import { ToBuyButtons, ToBuyStepper } from "../stash/ShopControls";
import { useBuyList } from "./useBuyList";
import { useBuyTools } from "./useBuyTools";

/** What to buy. */
export function BuyListSection({ toBuy, plan, project, stash, names, fileName, hint, onStart, bar }: {
  toBuy: ToBuy;
  plan: Plan;
  /** The list is this project's: orders are pinned to it, and only its colours show on their way. */
  project?: ProjectPlan;
  stash: ReadonlyMap<string, StashItem> | null;
  names?: ReadonlyMap<string, string>;
  fileName: string;
  hint?: boolean;
  onStart?: () => void;
  bar?: boolean;
}) {
  const b = useBuyList({ toBuy, plan, project, stash });
  const parts = { ToBuyStepper, ToBuyButtons, ExtraBuyButtons, ExtraBuyMenu };
  return <BuyListsView b={b} parts={parts} plan={plan} project={project} names={names} hint={hint} onStart={onStart} bar={bar}
    tools={<BuyToolsSection toBuy={toBuy} stash={stash} fileName={fileName} />} />;
}

/** Copy and CSV of what's to buy: in the list's bar, or a page's head. */
export function BuyToolsSection({ toBuy, stash, fileName }: { toBuy: ToBuy | null; stash: ReadonlyMap<string, StashItem> | null; fileName: string }) {
  const b = useBuyTools(toBuy, stash, fileName);
  return <BuyToolsView empty={b.empty} copied={b.copied} onCopy={b.copy} onDownload={b.download} />;
}

/** Nothing left to buy. */
export function AllSetSection(props: { title: string; hint: string; action?: ReactNode; testId?: string }) {
  return <AllSetView {...props} />;
}
