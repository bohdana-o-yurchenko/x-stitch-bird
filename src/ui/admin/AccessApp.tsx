"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { PLANS, ROLE_IDS, type Plan, type RoleId } from "@/core/access/access";
import type { AccessChange, AccountAccess } from "@/core/access/admin";
import { accessStore, adminAccess } from "@/editor/access";
import { useIsAdmin } from "../account/useIsAdmin";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { Async } from "../common/Async";
import { frame } from "../common/pageFrame";
import s from "./access.module.css";
import { Button, ButtonGroup, Checkbox, controlClass, GroupItem, RowsSkeleton, SearchField } from "../kit";
import { DateField } from "../common/DateField";
import { NOTE } from "@/core/text/limits";

/** A date input's value from an ISO time, and back (the end of that day, UTC). */
const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : "");
const endOf = (d: string) => (d ? `${d}T23:59:59.000Z` : undefined);

function changeOf(a: AccountAccess): AccessChange {
  return {
    plan: a.plan,
    ...(a.planUntil ? { until: a.planUntil } : {}),
    ...(a.note ? { note: a.note } : {}),
    grants: a.grants.map((g) => ({ role: g.role, ...(g.until ? { until: g.until } : {}), ...(g.note ? { note: g.note } : {}) })),
  };
}

/**
 * Who may use what (SPEC §15.68), for admins: find an account by email, set its plan (with an end) and its roles (SPEC
 * §15.79: design, stitching). For anyone else there is no such page.
 */
export default function AccessApp() {
  const t = useTranslations("accessPage");
  const tc = useTranslations("common");
  const { allowed, session } = useSignedInOnly();
  const admin = useIsAdmin();
  const [query, setQuery] = useState("");
  const [list, setList] = useState<{ query: string; rows: AccountAccess[] | null } | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!allowed || !admin) return;
    let live = true;
    const q = query;
    const timer = setTimeout(() => void adminAccess.list(q).then((rows) => live && setList({ query: q, rows })), 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [allowed, admin, query, tries]);

  if (!allowed || !admin) return null;
  const me = session?.user?.id ?? null;
  return (
    <div className={frame.page}>
      <main className={s.main} data-testid="access-page">
        <h1 className={s.title}>{t("title")}</h1>
        <p className={ui.hint}>{t("intro")}</p>
        <SearchField label={tc("searchFor.people")} title={t("search")} className={s.search} value={query} onChange={(v) => setQuery(v)} testId="access-search" />
        {!list || !list.rows ? (
          <Async data={null} failed={!!list && !list.rows} onRetry={() => { setList(null); setTries((n) => n + 1); }} errorTitle={t("failed")} skeleton={<RowsSkeleton rows={6} height={52} />}>
            {() => null}
          </Async>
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
  const grant = (r: RoleId) => draft.grants.find((g) => g.role === r);
  const setGrant = (r: RoleId, on: boolean) =>
    setDraft((d) => ({ ...d, grants: on ? [...d.grants.filter((g) => g.role !== r), { ...grant(r), role: r }] : d.grants.filter((g) => g.role !== r) }));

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
        <ButtonGroup  label={t("plan")}>
          {PLANS.map((p: Plan) => (
            <GroupItem key={p} on={draft.plan === p} onClick={() => setDraft((d) => ({ ...d, plan: p }))}>
              {t(`plan_${p}`)}
            </GroupItem>
          ))}
        </ButtonGroup>
        {draft.plan !== "free" && (
          <label className={s.until}>
            {t("until")}
            <DateField value={day(draft.until)} onChange={(v) => setDraft((d) => ({ ...d, until: endOf(v) }))} />
          </label>
        )}
        <input className={cx(controlClass(), s.note)} placeholder={t("note")} value={draft.note ?? ""} maxLength={NOTE} onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))} />
      </div>
      {/* roles (SPEC §15.79): one — that mode only; both — the switch; none — designing (an admin: both) */}
      <div className={s.fields} data-testid="access-roles">
        <span className={s.groupLabel}>{t("roles")}</span>
        {ROLE_IDS.map((r) => (
          <Checkbox onChange={(v) => setGrant(r, v)} checked={!!grant(r)} testId={`grant-${r}`} key={r}>
            {t(`role_${r}`)}
          </Checkbox>
        ))}
        <span className={ui.hint}>{t(account.admin ? "rolesHintAdmin" : "rolesHint")}</span>
        <span className={s.spacer} />
        {state === "failed" && <span className={ui.warn} role="alert">{t("saveFailed")}</span>}
        <Button variant="primary" size="sm" disabled={!dirty || state === "saving"} onClick={() => void save()} testId="access-save">
          {t("save")}
        </Button>
      </div>
    </li>
  );
}
