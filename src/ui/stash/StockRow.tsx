"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKey, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { NoteSign } from "../common/NoteSign";
import { rowStyles as r } from "../common/materialRowStyles";
import { Button, buttonClass, cx, Icon, Menu, MoreMenu, StockMeter, Swatch, useDevice, useFloatHost, type MenuItem, type StockParts } from "../kit";
import { AmountKnob, type AmountKnobProps } from "./AmountKnob";
import { useAmountWords } from "./useAmountWords";
import s from "./stockRows.module.css";

/** What the projects need of it: a bar, its parts said when pointed at; on touch one word beside a small bar. */
export interface RowMeter {
  label: string;
  parts: StockParts;
  hints?: { value?: string; coming?: string; missing?: string };
  word: string;
}

interface RowBase {
  code: string;
  name: string;
  hex?: string;
  meter?: RowMeter | null;
  /** Its card is open beside the list. */
  on?: boolean;
  onPick?: () => void;
  menu?: MenuItem[];
  /** A press on the code takes it along ("DMC 310"), said by `title`. */
  copy?: { press: () => void; title: string };
  /** For the list that holds the row (which colour it is). */
  data?: Record<`data-${string}`, string>;
  testId?: string;
}

const Meter = ({ meter, className }: { meter: RowMeter; className?: string }) => {
  const touch = useDevice() !== "laptop";
  return <StockMeter className={className} look={touch ? "line" : "bar"} label={meter.label} parts={meter.parts} hints={meter.hints} right={meter.word} testId="stock-meter" />;
};

/** The code opens its card, for the keyboard; only words when there is none. */
const Code = ({ code, on, onPick, copy }: Pick<RowBase, "code" | "on" | "onPick" | "copy">) =>
  onPick ? <button type="button" className={s.code} data-testid="stock-pick" aria-current={on || undefined} title={copy?.title} onClick={() => {
    copy?.press();
    onPick();
  }}>{code}{copy && <Icon name="copy" size="sm" />}</button> : <b className={s.code}>{code}</b>;

/** Anywhere on the row opens its card, but on what does something of its own. */
const rowPick = (onPick?: () => void) => onPick && ((e: React.MouseEvent) => !(e.target as Element).closest("button, input, a, [role=menu]") && onPick());

/**
 * A colour or a bead in the stash: its sample, code and name, what the projects need of it, how much there is — the
 * `AmountKnob` — its note and ⋯. On touch a tap on the amount opens `buttons` over the bottom bar, the list stays where it
 * is. `read`: the amount is only said. Without `amount` (a designer's list): no amount and no note's place. A `<li>` of a list.
 */
export function StockRow({ code, menuName = code, name, hex, round, mark, meter, note, amount, onUnread, onAmountKey, read, buttons, on, onPick, menu, copy, data, testId = "stock-row" }: RowBase & {
  round?: boolean;
  /** What the ⋯ is named for, where the code alone could be two rows' ("DMC 310"). */
  menuName?: string;
  /** Beside the code (one's own colour's dot). */
  mark?: ReactNode;
  note?: string;
  amount?: Omit<AmountKnobProps, "what" | "hex" | "onUnread" | "onOpen" | "open">;
  /** Something typed couldn't be read (the row says so itself). */
  onUnread?: () => void;
  /** Keys on the amount the knob has no use for (Ctrl+Z). */
  onAmountKey?: (e: ReactKey) => void;
  read?: boolean;
  /** On touch: what changes the amount (`OwnStock`). */
  buttons?: ReactNode;
}) {
  const t = useTranslations("stash");
  const touch = useDevice() !== "laptop";
  const words = useAmountWords()(amount?.kind ?? "thread", amount?.amount ?? { whole: 0, part: 0 });
  const row = useRef<HTMLLIElement>(null);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState<string | null>(null);
  useEffect(() => {
    if (!unread) return;
    const timer = setTimeout(() => setUnread(null), 4000);
    return () => clearTimeout(timer);
  }, [unread]);
  const opens = touch && !read && !!amount && !!buttons;
  // the chosen row stays in sight, over the buttons
  const keepSeen = (top: number) => {
    const li = row.current;
    if (!li || li.getBoundingClientRect().bottom <= top) return;
    li.style.scrollMarginBottom = `${window.innerHeight - top + 8}px`;
    li.scrollIntoView({ block: "nearest" });
    li.style.scrollMarginBottom = "";
  };
  return (
    <li ref={row} className={cx(r.row, s.row, touch && s.touch, (on || (open && opens)) && r.on, !!onPick && s.pick, !!meter && s.met)} data-row data-testid={testId} onClick={rowPick(onPick)} {...data}>
      <Swatch size="row" hex={hex} round={round} unknown={!hex} />
      <span className={s.words}>
        {mark ? <span className={s.marked}><Code {...{ code, on, onPick, copy }} />{mark}</span> : <Code {...{ code, on, onPick, copy }} />}
        {touch && note && <NoteSign text={note} testId="row-note" />}
        <span className={s.name} title={name}>{name}</span>
      </span>
      {unread ? <span className={cx(s.meter, s.unread)} role="alert">{unread}</span> : meter && <Meter meter={meter} className={s.meter} />}
      {amount && (read ? <span className={s.said}><b>{words.big}</b>{words.small && <small>{words.small}</small>}</span>
        : <span className={s.amount} data-amount onKeyDown={onAmountKey}><AmountKnob {...amount} what={code} hex={hex} onUnread={(x) => {
          setUnread(x);
          if (x) onUnread?.();
        }} onOpen={opens ? () => setOpen(!open) : undefined} open={open} /></span>)}
      {!touch && !!amount && <span className={s.note}>{note && <NoteSign text={note} testId="row-note" />}</span>}
      {!read && <MoreMenu testId="stock-more" label={t("moreFor", { colour: menuName })} of={[code, name].join(" ")} items={menu ?? []} />}
      {open && opens && <AmountSheet label={code} onShown={keepSeen} onClose={() => setOpen(false)}>{buttons}</AmountSheet>}
    </li>
  );
}

/** One at a time: the next row's takes the place of the last one's. */
let shut: (() => void) | null = null;

/** The amount's buttons over the bottom bar: the list goes on being read and scrolled behind it, its row in sight. */
function AmountSheet({ label, onShown, onClose, children }: { label: string; /** Where it begins, from the window's top. */ onShown: (top: number) => void; onClose: () => void; children: ReactNode }) {
  const t = useTranslations("stash");
  const host = useFloatHost();
  const box = useRef<HTMLDivElement>(null), close = useRef(onClose), seen = useRef(onShown);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const mine = () => close.current();
    if (shut !== mine) shut?.();
    shut = mine;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("[role=dialog], [role=menu]") && mine();
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      if (shut === mine) shut = null;
    };
  }, []);
  useLayoutEffect(() => {
    if (box.current) seen.current(box.current.getBoundingClientRect().top);
  }, []);
  return createPortal(
    <div ref={box} className={s.sheet} role="group" aria-label={label} data-testid="amount-sheet">
      <button type="button" className={s.grab} data-testid="amount-close" aria-label={t("closeAmount")} onClick={onClose}><i /></button>
      <div className={s.inSheet}>{children}</div>
    </div>, host ?? document.body);
}

/** A piece of fabric in the row: its size; `kept`: set aside for a project. */
export interface RowPiece {
  id: string;
  size: string;
  kept?: boolean;
  /** Said when pointed at: what it is set aside for. */
  title?: string;
}

/** "+ piece": the usual cuts, and a size of one's own. */
function AddPiece({ items, size }: { items: MenuItem[]; size?: "lg" }) {
  const t = useTranslations("stash");
  return <Menu className={buttonClass({ variant: "outline", size })} title={t("addPieceTitle")} name={t("addPieceTitle")} of={t("addPieceTitle")} label={<><Icon name="plus" />{t("addPieceShort")}</>} items={items} testId="add-piece" />;
}

/** A fabric in the stash: its pieces instead of an amount — two of them (one on touch) and how many more, each opens its card — and adding one (`cuts`). */
export function FabricStockRow({ code, name, hex, mark, note, meter, pieces, cuts, on, onPick, menu, copy, data, testId = "stock-row" }: RowBase & {
  pieces: readonly RowPiece[];
  cuts?: MenuItem[];
  /** Beside the code (one's own fabric's dot). */
  mark?: ReactNode;
  note?: string;
}) {
  const t = useTranslations("stash");
  const touch = useDevice() !== "laptop", size = touch ? "lg" : undefined;
  const shown = pieces.slice(0, touch && pieces.length > 1 ? 1 : 2), more = pieces.slice(shown.length);
  const words = (
    <span className={cx(s.words, s.cloth)}>
      {mark || note ? <span className={s.marked}><Code {...{ code, on, onPick, copy }} />{mark}{note && <NoteSign text={note} testId="row-note" />}</span> : <Code {...{ code, on, onPick, copy }} />}
      <span className={s.name} title={name}>{name}</span>
      {touch && meter && <Meter meter={meter} className={s.under} />}
    </span>
  );
  const buttons = (
    <span className={s.pieces}>
      {shown.map((p) => <Button key={p.id} size={size} className={s.piece} title={p.title} aria-label={t(p.kept ? "pieceKept" : "pieceOpen", { size: p.size })} onClick={onPick} testId="piece-chip">{p.size}{p.kept && <Icon name="check" size="sm" />}</Button>)}
      {more.length > 0 && <span className={s.more} title={more.map((p) => p.size).join(", ")} aria-label={t("morePieces", { n: more.length })}>+{more.length}</span>}
      {cuts && <AddPiece items={cuts} size={size} />}
    </span>
  );
  const sample = <Swatch size="row" cloth hex={hex} unknown={!hex} />, dots = menu && <MoreMenu testId="stock-more" label={t("moreFor", { colour: code })} of={[code, name].join(" ")} items={menu} />;
  return touch ? (
    <li className={cx(r.row, s.fabricTouch, on && r.on, !!onPick && s.pick)} data-row data-testid={testId} onClick={rowPick(onPick)} {...data}>
      <div className={s.line}>{sample}{words}{dots}</div>
      {buttons}
    </li>
  ) : (
    <li className={cx(r.row, s.fabric, on && r.on, !!onPick && s.pick)} data-row data-testid={testId} onClick={rowPick(onPick)} {...data}>
      {sample}{words}{meter && <Meter meter={meter} className={s.meter} />}{buttons}{dots}
    </li>
  );
}
