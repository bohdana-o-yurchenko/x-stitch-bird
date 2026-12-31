import type { RefWindowData, RefWindowFile } from "@/persistence/ports";
import { canvasToBlob } from "@/platform/images";
import type { Editor } from "../createEditor";
import { drawPdfPage } from "../images/pdfPages";

const SAVE_DELAY = 700;

/**
 * Reference photo windows per pattern (SPEC §11). The photo and the marks are stored pictures (ids); the window
 * record itself is small. Saving is disabled while a pattern's windows are being restored, so an empty list can
 * never overwrite stored ones.
 */
export class ReferenceService {
  private patternId: string | null = null;
  private ready = false;
  private dirty = false;
  private warned = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** Latest marks change per window, so a slow older save can't overwrite a newer one. */
  private marksVersion = new Map<string, number>();
  /** Windows deleted since the page was opened: their pictures stay till it closes, for Undo. */
  readonly deleted: RefWindowData[] = [];

  constructor(private ed: Editor) {}

  private get list() {
    return this.ed.state.references;
  }

  private setList(list: RefWindowData[]) {
    this.ed.store.setState({ references: list });
  }

  /** `incoming`: windows from a loaded .json file (pictures as data URLs). */
  async switchTo(patternId: string, incoming: unknown[] | null) {
    if (this.dirty) this.saveNow();
    this.patternId = patternId;
    this.ready = false;
    this.setList([]);
    // an empty list stays synchronous, so a window added right after loading (image → pattern) isn't lost
    const data = incoming ? (incoming.length ? await this.ed.images.refsFromFile(incoming) : []) : await this.ed.persistence.references.load(patternId);
    if (this.patternId !== patternId) return;
    this.ready = true;
    // a PDF window may wait for its page to be drawn (SPEC §15.41)
    this.setList((data ?? []).filter((d) => d && (d.image || d.pdf)));
    // windows that came inside a loaded file are stored right away
    if (incoming) this.save();
  }

  add(d: Pick<RefWindowData, "image" | "name"> & Partial<RefWindowData>) {
    const n = this.list.length;
    const w = typeof window === "undefined" ? 1400 : window.innerWidth;
    const ref: RefWindowData = {
      id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      x: Math.max(8, w - 380 - 360 - n * 28), y: 70 + n * 28, w: 360, h: 320,
      min: false, op: 1, view: null, tool: "marker", color: "#16A34A", size: 14, grid: false, showSt: false, marks: null,
      ...d,
    };
    this.setList([...this.list, ref]);
    this.ed.store.setState({ pendingTip: "reference" });
    this.save();
  }

  update(id: string, patch: Partial<RefWindowData>) {
    this.setList(this.list.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    this.save();
  }

  /** ✕ of a window (L15): off the screen, still listed in the panel. */
  hide(id: string) {
    this.update(id, { hidden: true });
  }

  /** On the screen again, open; `hidden` is stored only while it's true. */
  show(id: string) {
    this.setList(this.list.map((r) => {
      if (r.id !== id) return r;
      const shown = { ...r, min: false };
      delete shown.hidden;
      return shown;
    }));
    this.save();
  }

  /** Deletes a window. What it returns puts it back as it was, where it was: into its own design, if another is open by then. */
  remove(id: string): () => Promise<void> {
    const at = this.list.findIndex((r) => r.id === id), gone = this.list[at], patternId = this.patternId;
    if (gone) this.deleted.push(gone);
    this.marksVersion.delete(id);
    this.setList(this.list.filter((r) => r.id !== id));
    this.save();
    const put = (list: RefWindowData[]) => (!gone || list.some((r) => r.id === id) ? list : [...list.slice(0, at), gone, ...list.slice(at)]);
    return async () => {
      if (!gone || !patternId) return;
      if (this.patternId === patternId && this.ready) {
        this.setList(put(this.list));
        this.save();
        return;
      }
      const stored = this.ed.persistence.references;
      if (!(await stored.save(patternId, put(await stored.load(patternId)))).ok) this.ed.toast("toasts.refsTooBig");
    };
  }

  /**
   * Shows page `n` of a PDF window (SPEC §15.41): the page shown keeps its marks for when it's back; the new page
   * comes with its own (or none).
   */
  async showPage(id: string, n: number) {
    const r = this.list.find((x) => x.id === id);
    if (!r?.pdf) return;
    const page = Math.min(r.pdf.pages, Math.max(1, Math.round(n)));
    if (page === r.pdf.page) return;
    const drawn = await drawPdfPage(this.ed, r.pdf.source, page);
    if (!drawn) return this.ed.toast("toasts.badPdf");
    const now = this.list.find((x) => x.id === id);
    if (!now?.pdf || now.pdf.page !== r.pdf.page) return;
    const marks: Record<string, string> = { ...now.pdf.marks };
    if (now.marks) marks[now.pdf.page] = now.marks;
    else delete marks[now.pdf.page];
    const next = marks[page] ?? null;
    delete marks[page];
    this.marksVersion.delete(id);
    this.update(id, { image: drawn.image, marks: next, view: null, pdf: { ...now.pdf, page, ...(Object.keys(marks).length ? { marks } : { marks: undefined }) } });
  }

  /** A PDF window whose page this browser hasn't drawn (opened on another device, or from a file): drawn now. */
  async redrawPage(id: string) {
    const r = this.list.find((x) => x.id === id);
    if (!r?.pdf) return;
    const drawn = await drawPdfPage(this.ed, r.pdf.source, r.pdf.page);
    if (drawn && this.list.some((x) => x.id === id && x.image === r.image)) this.update(id, { image: drawn.image });
  }

  /** Stores the window's marks after a stroke, undo or clear; `null` = no marks. */
  async setMarks(id: string, canvas: HTMLCanvasElement | null) {
    const v = (this.marksVersion.get(id) ?? 0) + 1;
    this.marksVersion.set(id, v);
    const marks = canvas ? await this.ed.images.put(await canvasToBlob(canvas)) : null;
    if (this.marksVersion.get(id) === v && this.list.some((r) => r.id === id)) this.update(id, { marks });
  }

  /** The windows as written into a .json file. */
  exportFile(): Promise<RefWindowFile[]> {
    return this.ed.images.refsToFile(this.list);
  }

  save() {
    this.dirty = true;
    // a picture added to the demo (or an empty start) makes it a pattern worth keeping
    this.ed.autosave.adopt();
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.saveNow(), SAVE_DELAY);
  }

  saveNow() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.patternId || !this.ready) return;
    this.dirty = false;
    void this.ed.persistence.references.save(this.patternId, this.list).then((r) => {
      if (!r.ok && !this.warned) {
        this.warned = true;
        this.ed.toast("toasts.refsTooBig");
      }
    });
  }

  flush() {
    if (this.dirty) this.saveNow();
  }
}
