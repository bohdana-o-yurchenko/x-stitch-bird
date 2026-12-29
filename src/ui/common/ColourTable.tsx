"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button, cx, Disclosure, MoreMenu, Roll, Spinner, Swatch, useDevice, type MenuItem } from "../kit";
import { ColourWords } from "./ColourCell";
import r from "./materialRow.module.css";
import { StateCell, type StateKind } from "./StateCell";
import s from "./colourTable.module.css";

/** A colour, a bead or a fabric a project needs. */
export interface ColourTableRow {
  id: string;
  /** Its sample; none: its colour isn't known. */
  hex?: string;
  round?: boolean;
  cloth?: boolean;
  /** "DMC 321"; `copy`: a press copies it (not "Any fabric"). */
  code: string;
  copy?: boolean;
  title?: string;
  /** What it stands for in the design, and going back to that. */
  was?: { code: string; back?: () => void };
  /** How much is needed, and that in another unit ("12 m", "2 skeins"). */
  need: string;
  under?: string;
  /** Where it comes from (`SourceChip`), or the piece to buy (`CutSelect`). */
  source?: ReactNode;
  cut?: ReactNode;
  states?: readonly { kind: StateKind; text: ReactNode }[];
  note?: ReactNode;
  /** Instead of a state: what is to be done first ("Choose a fabric…"), or what is being found out. */
  act?: { label: string; press: () => void };
  wait?: string;
  menu?: MenuItem[];
  on?: boolean;
}

/**
 * What a project needs, a row each: its sample and code, how much, where it comes from, what state it is in, ⋯ on the row
 * under the pointer. On touch the state goes under it and where it comes from is in ⋯. `read`: nothing in it changes.
 * `more`: the ones that are ready, folded. Inside a `Moving` its rows go to their places.
 */
export function ColourTable({ label, rows, read, more, testId }: { label: string; rows: readonly ColourTableRow[]; read?: boolean; more?: { label: string; rows: readonly ColourTableRow[] }; testId?: string }) {
  const touch = useDevice() !== "laptop", Row = touch ? TouchRow : LaptopRow;
  const list = (of: readonly ColourTableRow[], name: string) => <ul className={cx(r.list, !touch && s.list)} aria-label={name}>{of.map((x) => <Row key={x.id} row={x} read={read} />)}</ul>;
  return (
    <div data-testid={testId}>
      {list(rows, label)}
      {!!more?.rows.length && <div className={s.more} data-move={`${label} ready`}><Disclosure label={<Counted text={more.label} />} size={touch ? "lg" : undefined}>{list(more.rows, more.label)}</Disclosure></div>}
    </div>
  );
}

/** "8 ready colours": its number rolls. */
function Counted({ text }: { text: string }) {
  const [, before = "", n, after = ""] = /^(\D*)(\d+)(.*)$/.exec(text) ?? [];
  return n ? <>{before}<Roll text={n} />{after}</> : text;
}

const sample = (x: ColourTableRow) => <Swatch size="row" hex={x.hex} round={x.round} cloth={x.cloth} unknown={!x.hex && !x.cloth} />;

function Words({ row, name }: { row: ColourTableRow; name?: string }) {
  const t = useTranslations("projectsPage");
  return (
    <ColourWords label={row.code} copy={row.copy === false ? undefined : row.code} name={name}
      note={row.was && <>{t("insteadOf")} <s>{row.was.code}</s>{row.was.back && <>, <button type="button" className={s.back} onClick={row.was.back}>{t("putBack")}</button></>}</>} />
  );
}

const States = ({ row }: { row: ColourTableRow }) => (
  <>
    {row.states?.map((x, i) => <StateCell key={i} kind={x.kind}>{x.text}</StateCell>)}
    {row.note && <span className={r.note}>{row.note}</span>}
  </>
);

/** ⋯ of a row. */
function More({ row }: { row: ColourTableRow }) {
  const t = useTranslations("stash");
  return <MoreMenu row={useDevice() === "laptop"} label={t("moreFor", { colour: row.code })} of={[row.code, row.title].filter(Boolean).join(" ")} items={row.menu ?? []} />;
}

function LaptopRow({ row, read }: { row: ColourTableRow; read?: boolean }) {
  return (
    <li className={cx(r.row, s.row, row.on && r.on)} data-row data-move={`needs ${row.id}`}>
      {sample(row)}
      <Words row={row} name={row.title} />
      <span className={r.amount}><b>{row.need}</b>{row.under && <small>{row.under}</small>}</span>
      {row.act && !read ? <span className={s.two}><Button variant="primary" onClick={row.act.press}>{row.act.label}</Button></span>
        : row.wait ? <span className={cx(s.two, s.wait)} role="status"><Spinner size="sm" />{row.wait}</span>
        : <><span className={s.source}>{!read && (row.source ?? (row.cut && <Cut>{row.cut}</Cut>))}</span><span className={s.states}><States row={row} /></span></>}
      <span className={s.tools}>{!read && <More row={row} />}</span>
    </li>
  );
}

/** The piece to buy, its name over it (the select says it itself). */
function Cut({ children }: { children: ReactNode }) {
  const t = useTranslations("stash");
  return <span className={s.cutBox}><small aria-hidden>{t("buyPiece")}</small>{children}</span>;
}

function TouchRow({ row, read }: { row: ColourTableRow; read?: boolean }) {
  const t = useTranslations("stash");
  const wide = useDevice() === "tablet" && row.cloth, asks = !read && row.act;
  const states = row.wait ? <span className={s.wait} role="status"><Spinner size="sm" />{row.wait}</span> : <States row={row} />;
  return (
    <li className={cx(r.row, s.stacked, row.on && r.on)} data-row data-move={`needs ${row.id}`}>
      <div className={s.line}>
        {sample(row)}
        <Words row={row} name={row.cloth ? [row.title, t("needsLow", { a: row.need })].filter(Boolean).join(", ") : row.title} />
        {!row.cloth && <span className={cx(r.amount, s.right)}><b>{row.need}</b>{row.under && <small>{row.under}</small>}</span>}
        {wide && !asks && <><span className={s.beside}>{states}</span>{!read && row.cut && <span className={s.cutBeside}>{row.cut}</span>}</>}
        {!read && <More row={row} />}
      </div>
      {!wide && !asks && <><div className={s.below}>{states}</div>{!read && row.cut && <div className={s.cut}><Cut>{row.cut}</Cut></div>}</>}
      {asks && <div className={s.cut}>{row.note && <p className={s.why}>{row.note}</p>}<Button variant="primary" size="lg" wide onClick={asks.press}>{asks.label}</Button></div>}
    </li>
  );
}
