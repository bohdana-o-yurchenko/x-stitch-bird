"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toBuyFor } from "@/core/projects/plan";
import { inQueue } from "@/core/projects/projects";
import { Link } from "@/i18n/navigation";
import { ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { BuyLists } from "./BuyLists";
import { useProjectsPage } from "./useProjectsPage";
import s from "./projects.module.css";

/**
 * What to buy (SPEC §15.72) for every open project together, after what the stash has — or for one of them. Each
 * colour says which projects it's for.
 */
export default function BuyPage() {
  const t = useTranslations("projectsPage");
  const { allowed, projects, plan, stash } = useProjectsPage();
  const [only, setOnly] = useState("");
  if (!allowed) return null;
  const open = plan?.projects.filter((p) => inQueue(p.project.status)) ?? [];
  const names = new Map(open.map((p) => [p.project.id, p.project.name]));
  const one = open.find((p) => p.project.id === only);
  return (
    <div className={home.page}>
      <main className={home.main} data-testid="buy-page">
        <Link href="/projects" className={s.back}>{t("backToProjects")}</Link>
        <div className={home.listHead}>
          <h2 className={s.pageTitle}>{t("toBuyAll")}</h2>
          <span className={home.spacer} />
          {open.length > 1 && (
            <select className={home.sort} aria-label={t("forProject")} value={only} onChange={(e) => setOnly(e.target.value)}>
              <option value="">{t("allOpen", { n: open.length })}</option>
              {open.map((p) => <option key={p.project.id} value={p.project.id}>{p.project.name}</option>)}
            </select>
          )}
        </div>
        <p className={ui.hint}>{t("toBuyAllHint", { n: one ? 1 : open.length })}</p>
        {!plan ? <p className={ui.hint}>{projects.failed ? t("unreachable") : t("loading")}</p>
          : <BuyLists toBuy={one ? toBuyFor(one) : plan.toBuy} plan={plan} project={one} stash={stash.items} names={one ? undefined : names} fileName={one ? one.project.name : t("toBuyAll")} />}
      </main>
      <HomeFooter />
    </div>
  );
}
