"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { nextUnmarked } from "@/core/readerCheck/next";
import { MAX_NOTE, type CheckItem, type CheckSuite, type Mark, type Marks } from "@/core/readerCheck/types";
import { cx } from "../common/widgets";
import s from "./check.module.css";
import { Button, HandOver, Icon, motion, Tag, TextArea, useBecame } from "../kit";

/**
 * What's on the test chart, numbered as on it, under headings (SPEC §15.51). The one picked unfolds into its card where it stands:
 * how the file writes it, and the two marks — all good (and the next one unfolds), or issues, with a note of what's wrong. The
 * marked ones are quieter than those left.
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
  const groups: { group: string; items: { item: CheckItem; n: number }[] }[] = [];
  suite.items.forEach((item, i) => {
    const last = groups[groups.length - 1];
    if (last?.group === item.group) last.items.push({ item, n: i + 1 });
    else groups.push({ group: item.group, items: [{ item, n: i + 1 }] });
  });
  const noted = selected && marks[selected]?.v === "issue";
  return (
    <HandOver className={s.list} testId="check-list" open={selected ? [selected, ...(noted ? [`${selected}:note`] : [])] : []}>
      {groups.map(({ group, items }) => (
        <section key={group} className={s.group}>
          <h3>{t(`groups.${group}`)}</h3>
          <ol>
            {items.map(({ item, n }) => {
              const m = marks[item.id], on = selected === item.id;
              return (
                <li key={item.id} className={cx(s.row, on && s.on, !on && m && s.did)}>
                  <button type="button" className={s.item} aria-expanded={on} onClick={() => onSelect(on ? null : item.id)} data-testid={`check-item-${n}`}>
                    <b className={s.num}>{n}</b>
                    <span className={s.what}>
                      {item.what[lang]}
                      {!item.area && <Tag className={s.tag}>{t("wholeFile")}</Tag>}
                      {item.absent && <Tag className={s.tag} tone="accent">{t("shouldBeMissing")}</Tag>}
                    </span>
                    <State mark={m} hidden={on} label={t(m ? (m.v === "ok" ? "ok" : "issue") : "notYet")} />
                  </button>
                  <div data-hand={item.id}>
                    {on && (
                      <div className={s.card}>
                        {item.how && <p className={s.how}>{item.absent ? item.how[lang] : <>{t("inFile")} <code>{item.how[lang]}</code></>}</p>}
                        <div className={s.marks} data-keep="">
                          <Button tight icon="check" variant="good" pressed={m?.v === "ok"} onClick={() => onMark(item.id, m?.v === "ok" ? null : { v: "ok" })} testId="check-ok">{t("ok")}</Button>
                          <Button tight icon="alert" variant="bad" pressed={m?.v === "issue"} onClick={() => onMark(item.id, m?.v === "issue" ? null : { v: "issue" })} testId="check-issue">{t("issue")}</Button>
                        </div>
                        <div data-hand={`${item.id}:note`}>
                          {m?.v === "issue" && (
                            <div className={s.noted}>
                              <Note saved={m.note ?? ""} placeholder={t("notePlaceholder")} onSave={(note) => onMark(item.id, note ? { v: "issue", note } : { v: "issue" })} />
                              <Button variant="primary" wide onClick={() => onSelect(nextUnmarked(suite.items, item.id, marks)?.id ?? null)}>{t("next")}</Button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </HandOver>
  );
}

/** What it was marked: drawn as it is marked; in the card the buttons say it. */
function State({ mark, hidden, label }: { mark?: Mark; hidden: boolean; label: string }) {
  const became = useBecame(hidden ? null : mark?.v);
  return <span className={cx(s.state, mark?.v === "issue" && s.bad)} aria-label={label}>{mark && !hidden && <Icon name={mark.v === "ok" ? "check" : "alert"} size="sm" className={cx(became && (mark.v === "ok" ? motion.draw : motion.signIn))} />}</span>;
}

/** What is wrong with it, kept on leaving the field. */
function Note({ saved, placeholder, onSave }: { saved: string; placeholder: string; onSave: (note: string) => void }) {
  const [note, setNote] = useState(saved);
  return <TextArea className={s.note} maxLength={MAX_NOTE} placeholder={placeholder} aria-label={placeholder} value={note} onChange={setNote} onBlur={() => note.trim() !== saved && onSave(note.trim())} testId="check-note" />;
}
