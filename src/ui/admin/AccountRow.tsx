"use client";

import { useTranslations } from "next-intl";
import { PLANS, ROLE_IDS, type Plan } from "@/core/access/access";
import type { AccountAccess } from "@/core/access/admin";
import { dayOfIso, endOfDay } from "@/core/time/days";
import { NOTE } from "@/core/text/limits";
import { DateField } from "../common/DateField";
import { cx, ui } from "../common/widgets";
import { Button, ButtonGroup, Checkbox, controlClass, GroupItem } from "../kit";
import { useAccessRow } from "./useAccessPage";
import s from "./access.module.css";

export function AccountRow({ account, onSaved }: { account: AccountAccess; onSaved: () => void }) {
  const t = useTranslations("accessPage");
  const { draft, setDraft, state, dirty, grant, setGrant, save } = useAccessRow(account, onSaved);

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
            <DateField value={dayOfIso(draft.until)} onChange={(v) => setDraft((d) => ({ ...d, until: endOfDay(v) }))} />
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
