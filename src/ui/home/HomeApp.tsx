"use client";

import { HomeView } from "./HomeView";
import { DesignCard, DesignLine, DesignRow } from "./DesignCard";
import { DesignMenu } from "./DesignMenu";
import { NewButtons, NewMenu } from "./NewMenu";
import { useHomePage } from "./useHomePage";

/**
 * The main page (SPEC §15.26, §15.37), signed in only (§15.39): the logo leads here from the editor. At the top, the
 * pattern last worked on — Continue, with its figures and the same actions as every pattern; below, every pattern of
 * the account (and of this browser) as a gallery or a list, with New ▾, and search and sorting once there are many.
 */
export default function HomeApp() {
  const vm = useHomePage();
  const { lib, currentItem, actions } = vm;
  // signed out there is only the editor (SPEC §15.39); until the one to continue is known, nothing (it comes first)
  if (!vm.allowed || vm.current === undefined) return null;
  return (
    <HomeView
      {...vm}
      currentFacts={currentItem && <DesignLine p={currentItem} lib={lib} />}
      currentMenu={currentItem && <DesignMenu p={currentItem} onlyHere={actions.signedIn && currentItem.where === "browser"} isCurrent {...actions} />}
      emptyActions={<NewButtons lib={lib} />}
      newMenu={<NewMenu lib={lib} />}
      card={(p) => <DesignCard key={p.id} p={p} onlyHere={p.where === "browser"} {...actions} />}
      row={(p) => <DesignRow key={p.id} p={p} onlyHere={p.where === "browser"} {...actions} />}
    />
  );
}
