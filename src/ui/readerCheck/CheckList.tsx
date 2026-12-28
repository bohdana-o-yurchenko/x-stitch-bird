"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { MAX_NOTE, type CheckItem, type CheckSuite, type Mark, type Marks } from "@/core/readerCheck/types";
import { cx } from "../common/widgets";
import s from "./check.module.css";
import { Button, Card, Disclosure, Icon, Tag, TextArea } from "../kit";

/**
 * What's on the test chart, numbered as on it, under headings (SPEC §15.51). The one picked stands over the list:
 * how the file writes it, and the two marks — all good, or issues (with a note of what's wrong).
 */
export function CheckList({ suite, marks, selected, onSelect, onMark, lang }: {
  suite: CheckSuite;
  marks: Marks;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onMark: (id: string, m: Mark | null) => void;
  lang: "uk" | "en";
}) {
  const t = useTranslations("readerCheck");
  const list = useRef<HTMLDivElement>(null);

  // the picked one in view (picked on the chart, or the next after a mark) — the list scrolls, not the page
  useEffect(() => {
    const box = list.current, el = selected ? box?.querySelector<HTMLElement>(`[data-id="${CSS.escape(selected)}"]`) : null;
    if (!box || !el) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    // below the group's sticky heading, with room for the item's buttons
    if (top < box.scrollTop + 40 || top + el.offsetHeight > box.scrollTop + box.clientHeight - 12) box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3), behavior: "smooth" });
  }, [selected]);

  const groups: { group: string; items: { item: CheckItem; n: number }[] }[] = [];
  suite.items.forEach((item, i) => {
    const last = groups[groups.length - 1];
    if (last?.group === item.group) last.items.push({ item, n: i + 1 });
    else groups.push({ group: item.group, items: [{ item, n: i + 1 }] });
  });

  const at = suite.items.findIndex((i) => i.id === selected);
  const item = suite.items[at];
  const m = item && marks[item.id];
  const tags = (i: CheckItem) => (
    <>
      {!i.area && <Tag className={s.tag}>{t("wholeFile")}</Tag>}
      {i.absent && <Tag className={s.tag} tone="accent">{t("shouldBeMissing")}</Tag>}
    </>
  );

  return (
    <>
      {item && (
        <div className={s.picked}>
          <Card block className={s.card}>
            <p className={s.pickedHead}><b>{at + 1}</b><span>{item.what[lang]}{tags(item)}</span></p>
            {item.absent && <p className={s.absent}>{item.how?.[lang] ?? t("shouldBeMissing")}</p>}
            {item.how && !item.absent && (
              <Disclosure key={item.id} label={t("details")}>
                <p className={s.how}>{t("inFile")} <code>{item.how[lang]}</code></p>
              </Disclosure>
            )}
            <div className={s.marks}>
              <Button tight icon="check" variant="good" pressed={m?.v === "ok"} onClick={() => onMark(item.id, m?.v === "ok" ? null : { v: "ok" })} testId="check-ok">{t("ok")}</Button>
              <Button tight icon="alert" variant="bad" pressed={m?.v === "issue"} onClick={() => onMark(item.id, m?.v === "issue" ? null : { v: "issue" })} testId="check-issue">{t("issue")}</Button>
            </div>
            {m?.v === "issue" && (
              <>
                <Note key={item.id} saved={m.note ?? ""} placeholder={t("notePlaceholder")} onSave={(note) => onMark(item.id, note ? { v: "issue", note } : { v: "issue" })} />
                <Button variant="primary" wide onClick={() => {
                  const next = [...suite.items.slice(at + 1), ...suite.items.slice(0, at)].find((i) => !marks[i.id]);
                  onSelect(next?.id ?? null);
                }}>{t("next")}</Button>
              </>
            )}
          </Card>
        </div>
      )}
      <div ref={list} className={s.list} data-testid="check-list">
        {groups.map(({ group, items }) => (
          <section key={group} className={s.group}>
            <h3>{t(`groups.${group}`)}</h3>
            <ol>
              {items.map(({ item, n }) => {
                const m = marks[item.id], on = selected === item.id;
                return (
                  <li key={item.id} data-id={item.id} className={cx(m?.v === "ok" && s.itemOk, m?.v === "issue" && s.itemBad)}>
                    <button type="button" className={cx(s.item, on && s.itemOn)} aria-current={on || undefined} onClick={() => onSelect(on ? null : item.id)} data-testid={`check-item-${n}`}>
                      <b className={s.num}>{n}</b>
                      <span className={s.what}>{item.what[lang]}{tags(item)}</span>
                      <span className={s.state} aria-label={m ? t(m.v === "ok" ? "ok" : "issue") : t("notYet")}>{m && <Icon name={m.v === "ok" ? "check" : "alert"} size="sm" />}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}

/** What is wrong with it, kept on leaving the field. */
function Note({ saved, placeholder, onSave }: { saved: string; placeholder: string; onSave: (note: string) => void }) {
  const [note, setNote] = useState(saved);
  return <TextArea className={s.note} maxLength={MAX_NOTE} placeholder={placeholder} aria-label={placeholder} value={note} onChange={setNote} onBlur={() => note.trim() !== saved && onSave(note.trim())} testId="check-note" />;
}
