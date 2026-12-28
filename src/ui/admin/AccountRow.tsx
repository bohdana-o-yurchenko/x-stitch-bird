"use client";

import { useTranslations } from "next-intl";
import { PLANS, ROLE_IDS } from "@/core/access/access";
import type { AccountAccess } from "@/core/access/admin";
import { dayOfIso, endOfDay } from "@/core/time/days";
import { NOTE } from "@/core/text/limits";
import { DateField } from "../common/DateField";
import { Button, Check, Chip, Icon, TextField } from "../kit";
import { useAccessRow } from "./useAccessPage";
import s from "./access.module.css";

export function AccountRow({ account, onSaved }: { account: AccountAccess; onSaved: () => void }) {
  const t = useTranslations("accessPage");
  const { draft, setDraft, state, dirty, grant, setGrant, save } = useAccessRow(account, onSaved);

  return (
    <li className={s.row} data-testid="access-row">
      <span className={s.avatar} aria-hidden><Icon name="me" /></span>
      <div className={s.who}>
        <b>{account.email || account.id}</b>
        {account.admin && <span className={s.badge}>{t("admin")}</span>}
      </div>
      <div className={s.fields}>
        <div className={s.plans} role="group" aria-label={t("plan")}>
          {PLANS.map((p) => (
            <Chip key={p} pressed={draft.plan === p} onClick={() => setDraft((d) => ({ ...d, plan: p }))} testId={`plan-${p}`}>
              {t(`plan_${p}`)}
            </Chip>
          ))}
        </div>
        {draft.plan !== "free" && (
          <label className={s.until}>
            {t("until")}
            <DateField size="sm" className={s.date} value={dayOfIso(draft.until)} onChange={(v) => setDraft((d) => ({ ...d, until: endOfDay(v) }))} />
          </label>
        )}
        <TextField size="sm" className={s.note} aria-label={t("note")} placeholder={t("note")} value={draft.note ?? ""} maxLength={NOTE} onChange={(v) => setDraft((d) => ({ ...d, note: v }))} />
      </div>
      {/* roles (SPEC §15.79): one — that mode only; both — the switch; none — designing (an admin: both) */}
      <span className={s.label}>{account.admin ? t("rolesHintAdmin") : t("roles")}</span>
      <div className={s.fields} data-testid="access-roles">
        {ROLE_IDS.map((r) => (
          <Check onChange={(v) => setGrant(r, v)} checked={!!grant(r)} testId={`grant-${r}`} key={r}>
            {t(`role_${r}`)}
          </Check>
        ))}
        <div className={s.end}>
          {state === "failed" && <span className={s.failed} role="alert">{t("saveFailed")}</span>}
          <Button variant="primary" disabled={!dirty} busy={state === "saving"} onClick={() => void save()} testId="access-save">
            {t("save")}
          </Button>
        </div>
      </div>
    </li>
  );
}
