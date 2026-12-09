"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import { skeinMetres } from "@/core/calculator/skeins";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { BeadStash, StashItem, ThreadStash } from "@/core/stash/stash";
import { beadFieldValue, formatThread, parseBeads, parseThread, withBeadField, type BeadField } from "@/core/stash/typed";
import { wantUnitOf } from "@/core/stash/wants";
import { stashStore } from "@/editor/stash";
import { useStash } from "./useStash";
import { cx } from "../common/widgets";
import { Icon } from "../common/Icon";
import { showToast } from "../common/PageToast";
import { focusNext, goTo, record, undoLast } from "./sitting";
import s from "./stashManager.module.css";

/** The bead field's unit: packs, beads (big ones) or grams (Preciosa). */
const beadField = (e: Pick<ColorEntry, "brand" | "pack"> | undefined): BeadField => wantUnitOf("bead", e) as BeadField;

/**
 * The amount between − and +, typed into (BACKLOG B61): at rest it reads as the words ("2 мотки · 3 м"); clicked, it's
 * the field — "2 + 3м", Enter saves and goes to the next row's.
 */
export function AmountField({ item, entry, stored, words, canEdit }: { item: ThreadStash | BeadStash; entry: ColorEntry; stored: StashItem | undefined; words: string; canEdit: boolean }) {
  const t = useTranslations("stash");
  const locked = !!useStash().locked;
  const m = t("metreMark");
  const label = `${entry.brand} ${entry.code}`;
  const field = item.what === "bead" ? beadField(libraryColor(entry.id) ?? entry) : null;
  const value = item.what === "thread" ? formatThread(item, m) : beadFieldValue(item, field!);
  /** What's typed, while the field is in use; else it shows the words for what's stored (changed elsewhere too). */
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? value;
  const [bad, setBad] = useState(false);
  const [saved, setSaved] = useState(0);
  /** What was saved last from this field: leaving it right after Enter doesn't save it twice. */
  const done = useRef<string | null>(null);

  /** Saves what's typed; false: it isn't an amount (the field says so). */
  const commit = (): boolean => {
    if (draft === null || text.trim() === value || text === done.current) {
      setBad(false);
      return true;
    }
    let next: StashItem;
    if (item.what === "thread") {
      const got = parseThread(text, skeinMetres({ brand: entry.brand }));
      if (!got) return fail();
      next = { ...item, ...got };
    } else {
      const n = parseBeads(text, field!);
      if (n === null) return fail();
      next = withBeadField(item, field!, n);
    }
    setBad(false);
    done.current = text;
    record(item.id, stored);
    stashStore.put(next);
    setSaved((n) => n + 1);
    setDraft(null);
    return true;
  };
  function fail() {
    setBad(true);
    showToast(t("badAmount"));
    return false;
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    if (e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!commit()) return;
      if (e.key === "Enter" && goTo.from === item.id && goTo.input) {
        goTo.from = null;
        goTo.input.focus();
        goTo.input.select();
        return;
      }
      focusNext(el, e.key === "ArrowUp" || e.shiftKey ? -1 : 1);
    } else if (e.key === "Escape") {
      setDraft(value);
      setBad(false);
    } else if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z" && text.trim() === value) {
      // nothing typed here: the sitting's last change goes back
      e.preventDefault();
      const id = undoLast();
      if (id) document.querySelector<HTMLInputElement>(`input[data-amount="${CSS.escape(id)}"]`)?.focus();
    }
  };
  const empty = !value;
  return (
    <span className={cx(s.field, bad && s.bad)}>
      <input className={cx(s.input, empty && draft === null && s.inputEmpty)} value={draft === null ? (empty ? "" : words) : draft} disabled={!canEdit || locked}
        inputMode="decimal" enterKeyHint="next" autoComplete="off" spellCheck={false}
        aria-label={t("fieldLabel", { code: label })} title={canEdit ? t("fieldTitle") : undefined} placeholder="—" data-amount={item.id} data-ref={entry.id} data-testid="row-amount"
        onFocus={(e) => {
          done.current = null;
          setDraft(value);
          const el = e.currentTarget;
          requestAnimationFrame(() => el.select());
        }}
        onBlur={() => {
          commit();
          setBad(false);
          setDraft(null);
        }}
        onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} />
      {saved > 0 && <span key={saved} className={s.saved} aria-hidden><Icon name="check" size={12} /></span>}
    </span>
  );
}

