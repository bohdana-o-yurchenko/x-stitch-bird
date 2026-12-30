"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cx, Icon, MoreMenu, Swatch, useDevice, type MenuItem } from "../kit";
import { BuyButtons } from "./BuyButtons";
import { ColourWords } from "./ColourCell";
import r from "./materialRow.module.css";
import { NoteSign } from "./NoteSign";
import { OrderButton, type BuyAction } from "./OrderButton";
import { StateCell, type StateKind } from "./StateCell";
import s from "./getRow.module.css";

/** A thing to get: a colour, a fabric with its sample, or something else (a frame) with the list's sign. */
export interface GetThing {
  hex?: string;
  round?: boolean;
  cloth?: boolean;
  /** "DMC 321"; `copy`: a press copies it (not "Any fabric"). None: only its name. */
  code?: string;
  copy?: boolean;
  title: string;
  /** One's own note about it. */
  mark?: string;
  /** Under its name ("there is some, but for …"). */
  note?: ReactNode;
}

/**
 * A row of what is to be got. buy — a project's Buy: how much (`amount`, where it can be changed), already ordered or bought; `state` way: it came; got: said, quiet ·
 * all — the project's other things: only what state each is in, and ⋯ · order — the shopping list: how many (`amount`: a
 * `Stepper`, a `CutSelect`), and what is done next. `read`: nothing in it changes. A `<li>` of a list.
 */
export function GetRow({ view = "buy", thing, state = "get", need, under, kind, word, wordNote, amount, onOrdered, onBought, onReceived, menu, read, dataRef, moveAs, testId }: {
  view?: "buy" | "all" | "order";
  thing: GetThing;
  state?: "get" | "way" | "got";
  /** buy: how much to get ("2 skeins"), and how much is needed ("12 m"); under an `amount` both are what is needed. */
  need?: string;
  under?: string;
  /** all, order: what state it is in. */
  kind?: StateKind;
  word?: ReactNode;
  wordNote?: ReactNode;
  amount?: ReactNode;
  onOrdered?: BuyAction;
  onBought?: BuyAction;
  onReceived?: BuyAction;
  menu?: MenuItem[];
  read?: boolean;
  /** Which thing it is (`data-ref`). */
  dataRef?: string;
  /** In a list that slides (`Moving`): what it is known by while it moves, one on the page. */
  moveAs?: string;
  testId?: string;
}) {
  const t = useTranslations("projectsPage");
  const ts = useTranslations("stash");
  const touch = useDevice() !== "laptop", size = touch ? "lg" : undefined;
  const sampled = !!thing.hex || !!thing.cloth, what = [thing.code, thing.title].filter(Boolean).join(" ");
  const sample = sampled ? <Swatch size="row" hex={thing.hex} round={thing.round} cloth={thing.cloth} /> : <span className={r.thing} aria-hidden><Icon name="list" size="sm" /></span>;
  const words = (extra?: ReactNode) => (
    <ColourWords label={thing.code ?? thing.title} copy={thing.code && thing.copy !== false ? thing.code : undefined} mark={thing.mark && <NoteSign text={thing.mark} />} name={thing.code ? thing.title : undefined}
      note={extra || thing.note ? <>{extra}{thing.note}</> : undefined} />
  );
  const said = kind && <><StateCell kind={kind}>{word}</StateCell>{wordNote && <span className={r.note}>{wordNote}</span>}</>;
  const more = !read && <MoreMenu row={view === "all" && !touch} label={ts("moreFor", { colour: what })} of={what} items={menu ?? []} />;
  const next = !read && (state === "way" ? onReceived && <OrderButton step="got" what={what} size={size} wide={touch && view === "order"} onPress={onReceived} />
    : state === "get" && view === "order" && onOrdered && <OrderButton what={what} size={size} wide={touch} onPress={onOrdered} />);
  const both = !read && state === "get" && onOrdered && onBought && <BuyButtons what={what} size={size} wide={touch} under={touch} onOrdered={onOrdered} onBought={onBought} />;
  // pressed: the row says it where the buttons were, then goes
  const isDone = (a?: BuyAction) => !!a && typeof a !== "function" && !!a.done;
  const answer = (isDone(onBought) || isDone(onReceived) || isDone(onOrdered)) && (
    <span className={cx(s.answer, touch && s.lg)} role="status">
      {isDone(onOrdered) ? <StateCell just kind="way">{t("checkOrdered")}</StateCell> : <StateCell just kind="ok">{t(isDone(onBought) ? "boughtState" : "receivedState")}</StateCell>}
    </span>
  );
  const got = state === "got" && <StateCell kind="ok">{t("boughtState")}</StateCell>;
  const look = cx(r.row, s[view], touch && s.touch);
  const own = { className: look, "data-row": true, "data-ref": dataRef, "data-testid": testId, "data-move": moveAs };

  if (view === "all") return touch
    ? <li {...own}>{sample}<span className={s.grow}><b>{thing.title}</b><span className={s.under}>{said}</span></span>{more}</li>
    : <li {...own}>{sample}<b className={s.name}>{thing.title}</b><span>{said}</span><span className={s.end}>{more}</span></li>;
  if (view === "order") return touch
    ? <li {...own}><div className={s.line}>{sample}<span className={s.grow}>{words()}</span>{more}</div><div className={s.said}>{said}</div><div className={s.next}>{answer || <>{!read && state === "get" && amount && <span>{amount}</span>}{next}</>}</div></li>
    : <li {...own} data-cloth={thing.cloth || undefined}>{sample}{words()}<span>{said}</span><span className={s.many}>{!read && state === "get" && amount}</span><span className={s.end}>{answer || next}</span>{more}</li>;
  return touch
    ? (
      <li {...own}>
        {sample}
        <span className={s.grow}>{words((need || under) && <span className={s.need}>{need && <b>{need}</b>} {under}</span>)}</span>
        {state === "way" ? answer || next : next}{got}
        {amount && !read && <div className={s.whole}>{amount}</div>}
        {both && <div className={s.whole}>{answer || both}</div>}
      </li>
    ) : (
      <li {...own}>
        <span className={s.line}>{sample}{words()}</span>
        {amount && !read ? <span className={cx(r.amount, s.count)}>{amount}{(need || under) && <small>{ts("needsLow", { a: [need, under].filter(Boolean).join(", ") })}</small>}</span>
          : <span className={r.amount}>{need && <b>{need}</b>}{under && <small>{under}</small>}</span>}
        <span className={s.end}>{answer || <>{both}{next}{got}</>}</span>
      </li>
    );
}
