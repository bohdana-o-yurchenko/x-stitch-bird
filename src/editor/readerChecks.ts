import { exportOxs } from "@/core/formats/oxs/exportOxs";
import { chartPdf } from "@/core/formats/pdf/chartPdf";
import { checkPatternKeeper, patternKeeperPdf } from "@/core/formats/pdf/patternKeeper";
import type { Translate } from "@/core/labels/keyLabel";
import { SUITES } from "@/core/readerCheck/suites";
import type { CheckKind, CheckRun, CheckSuite } from "@/core/readerCheck/types";
import { applyWhenOpen, firstReadFailed, itemsNow, itemsWhenOpen, whenOpenFor } from "./sync/open";
import { accountSync } from "./sync/account";

export { firstReadFailed };
import { downloadFile } from "@/platform/files";
import { strokeLineStyle } from "@/render/primitives/lineStyles";
import type { Ctx } from "@/render/primitives/cells";
import { pdfFonts } from "./actions/importExport";

/*
 * "Does my app read it?" (SPEC §15.51) outside the editor: the test charts, their files to download, and the checks
 * people make of them — in this browser signed out (one per kind of file), in the account signed in (as many as they
 * like, up to the account's limit).
 */

export type { CheckKind, CheckRun, CheckSuite };
/** `full`: the account keeps its most. */
export type CheckSaved = "saved" | "full" | "failed";

const built = new Map<CheckKind, CheckSuite>();
/** A kind's test chart, made once. */
export function checkSuite(kind: CheckKind): CheckSuite {
  if (!built.has(kind)) built.set(kind, SUITES[kind]());
  return built.get(kind)!;
}

export interface CheckStore {
  /** Several checks of one kind of file may be kept (signed in). */
  many: boolean;
  /** Null when the account can't be reached. */
  list(): Promise<CheckRun[] | null>;
  save(c: CheckRun): Promise<CheckSaved>;
  remove(id: string): Promise<boolean>;
}

/**
 * The checks (B68 step B): records of the kind `check` — the account's when signed in (several of a kind), the guest's
 * database signed out (one per kind of file: saving one replaces the other; adopted at the next sign-in).
 */
export function checkStore(user: string | null): CheckStore {
  const signedIn = !!user;
  const list = async () => (await itemsWhenOpen<CheckRun>("check", { user, partial: true })).map((c) => ({ ...c, updated: c.updated ?? 0 })).sort((a, b) => b.updated - a.updated);
  return {
    many: signedIn,
    list,
    // written at once in one go (a page closing right after a mark still keeps it): signed out, the one of its kind replaced
    async save(c) {
      const run = { ...c, updated: Date.now() };
      const others = signedIn ? [] : itemsNow<CheckRun>("check").filter((x) => x.kind === c.kind && x.id !== c.id);
      const e = accountSync.get().engine ?? (await whenOpenFor(user));
      try {
        await e.applyMany([...others.map((x) => ({ kind: "check" as const, id: x.id, change: "check.remove", args: [] })), { kind: "check" as const, id: c.id, change: "check.put", args: [run] }]);
        return "saved";
      } catch {
        return "failed";
      }
    },
    remove: (id) => applyWhenOpen("check", id, "check.remove", []),
  };
}

export const newCheckId = () => Math.random().toString(36).slice(2, 12);

const FILE_NAMES: Record<CheckKind, string> = { oxs: "ptashechka-check.oxs", pk: "ptashechka-check-pattern-keeper.pdf", pdf: "ptashechka-check-chart.pdf" };

/** Downloads a kind's test file. `t`: the interface's translations (the PDF chart's own texts). */
export async function downloadCheckFile(kind: CheckKind, t: Translate): Promise<void> {
  const p = checkSuite(kind).pattern;
  if (kind === "oxs") return downloadFile(FILE_NAMES.oxs, exportOxs(p));
  const fonts = await pdfFonts();
  const pdf = kind === "pk"
    ? await patternKeeperPdf(p, checkPatternKeeper(p), { fonts })
    : await chartPdf(p, { fonts, t, lineStyle: (g, x1, y1, x2, y2, w, u, sym) => strokeLineStyle(g as unknown as Ctx, x1, y1, x2, y2, w, u, sym) });
  downloadFile(FILE_NAMES[kind], new Blob([pdf as BlobPart], { type: "application/pdf" }));
}
