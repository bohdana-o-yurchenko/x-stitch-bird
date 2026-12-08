"use client";

import { ListHead } from "../common/ListHead";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { toBuyFor } from "@/core/projects/plan";
import { inQueue } from "@/core/projects/projects";
import { cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { projectsStore } from "@/editor/projects";
import { Async } from "../common/Async";
import home from "../home/home.module.css";
import { MaterialsNav } from "../threads/MaterialsNav";
import threads from "../threads/threads.module.css";
import { BuyLists, BuyTools } from "./BuyLists";
import { lacksOf } from "./parts";
import { useProjectsPage } from "./useProjectsPage";
import { LateOrders } from "../stash/LateOrders";
import { TableSkeleton } from "../kit";

/**
 * Shopping (SPEC §15.72, §15.84), a page of its own: what to buy for the open projects together, after what the stash
 * has — laid out as Floss and Beads: the projects on the left (as the brands: each with how many it lacks; all of
 * them at the bottom), the lists on the right, each scrolling on its own. Each colour says which projects it's for.
 */
export default function BuyPage() {
  const t = useTranslations("projectsPage");
  const { allowed, projects, plan, stash, canEdit } = useProjectsPage();
  const [only, setOnly] = useState<string | null>(null);
  if (!allowed) return null;
  const open = plan?.projects.filter((p) => inQueue(p.project.status)) ?? [];
  const names = new Map(open.map((p) => [p.project.id, p.project.name]));
  // in the side bar only the projects with something to buy or on its way (not kits with everything there)
  const listed = open.filter((p) => p.project.id === only || lacksOf(p) > 0 || [...p.threads, ...p.beads].some((l) => !l.would && (l.short > 0 || l.coming > 0)) || !!p.fabric?.piece?.ordered);
  const one = open.find((p) => p.project.id === only);
  const toBuy = plan ? (one ? toBuyFor(one) : plan.toBuy) : null;
  const count = toBuy ? toBuy.threads.length + toBuy.beads.length + toBuy.fabrics.length : 0;
  return (
    <div className={cx(home.page, threads.page)}>
      <main className={cx(home.main, threads.main)} data-testid="buy-page">
        <div className={threads.layout}>
          <MaterialsNav quick={[]} testId="buy-projects" brands={listed.map((p) => [p.project.id, lacksOf(p)] as const)} brand={one ? only : null} onBrand={setOnly}
            labelOf={(id) => names.get(id) ?? ""} all={{ label: t("allOpenShort"), count: plan ? plan.toBuy.threads.length + plan.toBuy.beads.length + plan.toBuy.fabrics.length : 0 }}
            series={null} onSeries={() => {}} filtering={false} />
          <section className={threads.listSide}>
            {/* as Floss' head: the title and how many, what's done with it */}
            <ListHead title={one ? one.project.name : t("toBuyAll")} count={toBuy ? count : null} className={threads.listHead}>
              <BuyTools toBuy={toBuy} stash={stash.items} fileName={one ? one.project.name : t("toBuyAll")} />
            </ListHead>
            <Async data={plan && toBuy ? { plan, toBuy } : null} failed={projects.failed} onRetry={projectsStore.reload} errorTitle={t("unreachable")} skeleton={<TableSkeleton rows={8} cols={5} rowHeight={54} />}>
              {({ plan, toBuy }) => (
              <div className={threads.scroll}>
                {!canEdit && <p className={ui.hint} data-testid="read-only">{t("readOnly")}</p>}
                <LateOrders review={false} />
                <BuyLists toBuy={toBuy} plan={plan} project={one} stash={stash.items} names={one ? undefined : names} fileName={one ? one.project.name : t("toBuyAll")} bar={false} />
              </div>
              )}
            </Async>
          </section>
        </div>
      </main>
      <HomeFooter />
    </div>
  );
}
