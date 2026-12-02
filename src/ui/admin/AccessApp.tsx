"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { FEATURE_IDS, isRole, PLANS, ROLE_IDS, type FeatureId, type Plan } from "@/core/access/access";
import type { AccessChange, AccountAccess } from "@/core/access/admin";
import { accessStore, adminAccess } from "@/editor/access";
import { useRouter } from "@/i18n/navigation";
import { useIsAdmin } from "../account/useIsAdmin";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import s from "./access.module.css";

/** A date input's value from an ISO time, and back (the end of that day, UTC). */
const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : "");
const endOf = (d: string) => (d ? `${d}T23:59:59.000Z` : undefined);

function changeOf(a: AccountAccess): AccessChange {
  return {
    plan: a.plan,
    ...(a.planUntil ? { until: a.planUntil } : {}),
    ...(a.note ? { note: a.note } : {}),
    grants: a.grants.map((g) => ({ feature: g.feature, ...(g.until ? { until: g.until } : {}), ...(g.note ? { note: g.note } : {}) })),
  };
}

/**
 * Who may use what (SPEC §15.68), for admins: find an account by email, set its plan (with an end), its roles (SPEC
 * §15.79: design, stitching) and give it features by hand (testers). Anyone else is sent to their patterns.
 */
export default function AccessApp() {
  const t = useTranslations("accessPage");
  const router = useRouter();
  const { allowed, session } = useSignedInOnly();
  const admin = useIsAdmin();
  const [query, setQuery] = useState("");
  const [list, setList] = useState<{ query: string; rows: AccountAccess[] | null } | null>(null);

  useEffect(() => {
    if (allowed && !admin) router.replace("/patterns");
  }, [allowed, admin, router]);

  useEffect(() => {
    if (!allowed || !admin) return;
    let live = true;
    const q = query;
    const timer = setTimeout(() => void adminAccess.list(q).then((rows) => live && setList({ query: q, rows })), 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [allowed, admin, query]);

  if (!allowed || !admin) return null;
  const me = session?.user?.id ?? null;
  return (
    <div className={home.page}>
      <main className={s.main} data-testid="access-page">
        <h1 className={s.title}>{t("title")}</h1>
        <p className={ui.hint}>{t("intro")}</p>
        <input className={cx(ui.input, s.search)} type="search" placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} data-testid="access-search" />
        {!list ? (
          <p className={ui.hint}>{t("loading")}</p>
        ) : !list.rows ? (
          <p className={ui.hint} role="alert">{t("failed")}</p>
        ) : list.rows.length === 0 ? (
          <p className={ui.hint}>{t("none")}</p>
        ) : (
          <ul className={s.list}>
            {list.rows.map((a) => <AccountRow key={a.id} account={a} onSaved={() => a.id === me && accessStore.reload(me)} />)}
          </ul>
        )}
      </main>
      <HomeFooter />
    </div>
  );
}

function AccountRow({ account, onSaved }: { account: AccountAccess; onSaved: () => void }) {
  const t = useTranslations("accessPage");
  const [saved, setSaved] = useState(() => changeOf(account));
  const [draft, setDraft] = useState(saved);
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const grant = (f: FeatureId) => draft.grants.find((g) => g.feature === f);
  const setGrant = (f: FeatureId, on: boolean, until?: string) =>
    setDraft((d) => ({ ...d, grants: on ? [...d.grants.filter((g) => g.feature !== f), { ...grant(f), feature: f, ...(until !== undefined ? { until: endOf(until) } : {}) }] : d.grants.filter((g) => g.feature !== f) }));

  const save = async () => {
    setState("saving");
    const clean = JSON.parse(JSON.stringify(draft)) as AccessChange;
    if (await adminAccess.set(account.id, clean)) {
      setSaved(clean);
      setDraft(clean);
      setState("idle");
      onSaved();
    } else setState("failed");
  };

  return (
    <li className={s.row} data-testid="access-row">
      <div className={s.who}>
        <b>{account.email || account.id}</b>
        {account.admin && <span className={s.badge}>{t("admin")}</span>}
      </div>
      <div className={s.fields}>
        <div className={ui.seg} role="radiogroup" aria-label={t("plan")}>
          {PLANS.map((p: Plan) => (
            <button key={p} type="button" role="radio" aria-checked={draft.plan === p} className={cx(draft.plan === p && ui.on)} onClick={() => setDraft((d) => ({ ...d, plan: p }))}>
              {t(`plan_${p}`)}
            </button>
          ))}
        </div>
        {draft.plan !== "free" && (
          <label className={s.until}>
            {t("until")}
            <input className={ui.input} type="date" value={day(draft.until)} onChange={(e) => setDraft((d) => ({ ...d, until: endOf(e.target.value) }))} />
          </label>
        )}
        <input className={cx(ui.input, s.note)} placeholder={t("note")} value={draft.note ?? ""} maxLength={200} onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))} />
      </div>
      {/* roles (SPEC §15.79): one — that mode only; both — the switch; none — designing */}
      <div className={s.fields} data-testid="access-roles">
        <span className={s.groupLabel}>{t("roles")}</span>
        {ROLE_IDS.map((f) => (
          <label key={f} className={ui.chk}>
            <input type="checkbox" checked={!!grant(f)} onChange={(e) => setGrant(f, e.target.checked)} data-testid={`grant-${f}`} />
            {t(`feature_${f}`)}
          </label>
        ))}
        <span className={ui.hint}>{t("rolesHint")}</span>
      </div>
      <div className={s.fields}>
        <span className={s.groupLabel}>{t("features")}</span>
        {FEATURE_IDS.filter((f) => !isRole(f)).map((f) => {
          const g = grant(f);
          return (
            <span key={f} className={s.grant}>
              <label className={ui.chk}>
                <input type="checkbox" checked={!!g} onChange={(e) => setGrant(f, e.target.checked)} data-testid={`grant-${f}`} />
                {t(`feature_${f}`)}
              </label>
              {g && <input className={cx(ui.input, s.date)} type="date" aria-label={t("until")} title={t("until")} value={day(g.until)} onChange={(e) => setGrant(f, true, e.target.value)} />}
            </span>
          );
        })}
        <span className={s.spacer} />
        {state === "failed" && <span className={ui.warn} role="alert">{t("saveFailed")}</span>}
        <button type="button" className={cx(ui.btn, ui.primary, ui.sm)} disabled={!dirty || state === "saving"} onClick={() => void save()} data-testid="access-save">
          {t("save")}
        </button>
      </div>
    </li>
  );
}
