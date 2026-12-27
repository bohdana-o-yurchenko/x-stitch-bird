"use client";

import type { PatternSummary } from "@/editor/types";
import { HomeView } from "./HomeView";
import { DesignCard, DesignOnTop, DesignRow } from "./DesignCard";
import { NewButtons, NewMenu } from "./NewMenu";
import { useHomePage } from "./useHomePage";

/**
 * The main page (SPEC §15.26, §15.37), signed in only (§15.39): the logo leads here from the editor. At the top, the
 * three patterns last worked on — Continue, with their figures and the same actions as every pattern; below, every
 * pattern of the account (and of this browser), those three too, as a gallery or a list, with New ▾, search and sorting.
 */
export default function HomeApp() {
  const vm = useHomePage();
  const { lib, current, actions } = vm;
  // signed out there is only the editor (SPEC §15.39); until the one to continue is known, nothing (it comes first)
  if (!vm.allowed || vm.current === undefined) return null;
  const of = (p: PatternSummary) => ({ p, onlyHere: p.where === "browser", isCurrent: p.id === current?.id, ...actions });
  return (
    <HomeView
      {...vm}
      topCard={(p, i) => <DesignOnTop key={p.id} first={!i} picture={current?.preview} {...of(p)} />}
      emptyActions={<NewButtons lib={lib} />}
      newMenu={<NewMenu lib={lib} />}
      card={(p) => <DesignCard key={p.id} {...of(p)} />}
      row={(p) => <DesignRow key={p.id} {...of(p)} />}
    />
  );
}
