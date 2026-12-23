"use client";

import { useEffect, useState } from "react";
import { type RoleId } from "@/core/access/access";
import type { AccessChange, AccountAccess } from "@/core/access/admin";
import { accessStore, adminAccess } from "@/editor/access";
import { useIsAdmin } from "../account/useIsAdmin";
import { useSignedInOnly } from "../account/useSignedInOnly";

function changeOf(a: AccountAccess): AccessChange {
  return {
    plan: a.plan,
    ...(a.planUntil ? { until: a.planUntil } : {}),
    ...(a.note ? { note: a.note } : {}),
    grants: a.grants.map((g) => ({ role: g.role, ...(g.until ? { until: g.until } : {}), ...(g.note ? { note: g.note } : {}) })),
  };
}

/** The access page: the accounts found by what's typed. */
export function useAccessPage() {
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

  const me = session?.user?.id ?? null;
  const retry = () => {
    setList(null);
    setTries((n) => n + 1);
  };
  /** One's own access changed: read again, so the pages follow. */
  const onSaved = (id: string) => id === me && accessStore.reload(me);
  return { shown: allowed && admin, query, setQuery, list, retry, onSaved };
}

export type AccessVM = ReturnType<typeof useAccessPage>;

/** One account's plan and roles: the draft, whether it differs from what's saved, and Save. */
export function useAccessRow(account: AccountAccess, onSaved: () => void) {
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

  return { draft, setDraft, state, dirty, grant, setGrant, save };
}
