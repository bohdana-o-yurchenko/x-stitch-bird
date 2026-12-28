import type { Item } from "@/core/sync/rebase";
import type { Problem } from "@/core/sync/store";
import type { SyncEngine } from "@/editor/sync/engine";
import { showError, showToast } from "./PageToast";
import { deviceWords, type SyncT } from "./syncWords";

/*
 * A sync problem in words, and its answer: what it is about, what happened, the buttons, the toast after one.
 */

/** The catalogues' id prefixes, as their brands are said (no catalogue loaded for a toast — it's in every bar). */
const BRANDS: Record<string, string> = { dmc: "DMC", anchor: "Anchor", madeira: "Madeira", dimensions: "Dimensions", avrora: "Avrora", cxc: "CXC", bead: "Mill Hill", preciosa: "Preciosa" };

/** Kinds whose things have names of their own, said with the kind before them ("Project “Storks”"). */
const NAMED = ["project", "pattern", "special", "preset", "fabric"] as const;
type Named = (typeof NAMED)[number];

/**
 * What an item is, said short: its own name in quotes (a project, a fabric of one's own, a stitch), a colour's brand and number
 * ("DMC 310"), a day of progress by its project and date — else what kind of thing it is.
 */
export function nameOf(engine: SyncEngine, t: SyncT, p: Problem): string {
  return about(engine, t, p).what;
}

/** `named`: the kind to say before it, when it is called by a name of its own. */
function about(engine: SyncEngine, t: SyncT, p: Problem): { what: string; named?: Named } {
  const { kind, id, args } = p.entry, n = p.notice;
  const copy = n?.kind === "deletedElsewhere" ? n.ours : n && n.kind !== "clamped" ? n.theirs : null;
  const typed = args[0] && typeof args[0] === "object" && "id" in args[0] ? (args[0] as Item) : null;
  const item = copy ?? engine.get(kind, id) ?? typed;
  const text = (v: unknown) => (typeof v === "string" && v ? v : null);
  if (kind === "progress") {
    const project = text(item?.project), day = text(item?.day) ?? id.split(":").pop()!;
    const name = project ? text(engine.get("project", project)?.name) : null;
    return { what: `${name ? t("named", { name }) : t("kinds.progress")} · ${day}` };
  }
  const name = text(item?.name);
  if (name && kind !== "floss" && kind !== "bead") return { what: t("named", { name }), named: NAMED.find((k) => k === kind) };
  if (text(item?.brand) && text(item?.code)) return { what: `${item!.brand as string} ${item!.code as string}` };
  if (text(item?.maker)) return { what: [item!.maker, item!.line, item!.colourName].filter(Boolean).join(" ") };
  if (kind === "stash" || kind === "want" || kind === "note") {
    const ref = text(item?.ref) ?? id.replace(/^[a-z]+:/, "").replace(/[@~].*$/, "");
    const [prefix, code] = ref.split(":") as [string, string | undefined];
    return { what: code && BRANDS[prefix] ? `${BRANDS[prefix]} ${code.split("/")[0]}` : ref };
  }
  return { what: t(`kinds.${kind}`) };
}

/** The device that wrote the other side, short enough for a button: "Android", without its browser. */
const otherSide = (engine: SyncEngine, t: SyncT, by: string | null) => engine.deviceName(by)?.split(" · ")[0] || t("fromAnotherDevice");

/**
 * A problem as said: what happened to what, and (a notice) the button that answers it. A conflict names both sides by
 * device and time (redesign L9): `action` takes theirs, `keep` leaves mine; `now`: the panel's words, where both stand under
 * it. `when`: how a time is said.
 */
export function lineOf(engine: SyncEngine, t: SyncT, p: Problem, when: (at: number) => string): { text: string; now?: string; action?: string; keep?: string } {
  const { what, named } = about(engine, t, p), n = p.notice;
  if (!n || n.kind === "clamped") return { text: t("problemLine", { what: named ? t(`thing.${named}`, { what }) : what, why: t(`errors.${p.error}`) }) };
  const by = engine.deviceName(n.by), device = by ? deviceWords(by) : t("anotherDevice");
  if (n.kind === "overridden") return { text: t("overridden", { what, device }), now: t("conflict", { what }), action: t("takeFrom", { device: otherSide(engine, t, n.by), time: n.at ? when(n.at) : "none" }), keep: t("keepThis", { time: n.mineAt ? when(n.mineAt) : "none" }) };
  if (n.kind === "deletedElsewhere") return { text: t("deletedElsewhere", { what, device }), action: t("restore") };
  return { text: t("deletedChanged", { what, device }), action: t("undoDelete") };
}

/** A kept notice answered (`keep`: a conflict, with mine). After a conflict a toast says which side it is now, with Undo. */
export async function answer(engine: SyncEngine, t: SyncT, p: Problem, failed: string, keep = false) {
  const notSaved = () => showError(failed);
  const what = nameOf(engine, t, p);
  try {
    const undo = await (keep ? engine.keepProblem(p.key!) : engine.answerProblem(p.key!));
    if (p.notice?.kind !== "overridden") return;
    showToast(keep ? t("keptThis", { what }) : t("tookFrom", { what, device: otherSide(engine, t, p.notice.by) }), undo ? () => undo().catch(notSaved) : undefined);
  } catch {
    notSaved();
  }
}
