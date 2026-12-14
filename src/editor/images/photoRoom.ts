import { accountPictureApi } from "@/persistence";
import { imageId } from "@/persistence/blobs";
import type { Editor } from "../createEditor";
import { canAddPattern } from "@/core/access/room";
import { checkBytes, checkPattern, notePicture, room } from "../room";

/**
 * Signed in, before a photo is attached: is there room for it in the account (SPEC §15.35, quick wins QW5)? Asked of
 * the room as this device knows it — so offline too. When there isn't, the dialog says what to remove and it isn't
 * added. A photo the account already has takes no more room; one that fits is counted until the account has it.
 */
export async function photoFits(ed: Editor, blob: Blob): Promise<boolean> {
  if (!ed.state.account) return true;
  const id = await imageId(blob);
  const check = await checkBytes(blob.size, id);
  if (!check.ok) {
    // already in the account (sent from another pattern or device): no more room taken
    if (navigator.onLine && (await accountPictureApi.has(id).catch(() => false))) return true;
    ed.openDialog({ type: "room", check, local: room.get()?.local ?? !navigator.onLine });
    return false;
  }
  notePicture(id, blob.size);
  return true;
}

/**
 * Signed in, before a new pattern is made in the editor (a blank one, from a picture, a PDF chart, a file the account
 * doesn't have): is there room for it (QW5)? Not: the room dialog, and nothing is made.
 */
export async function patternFits(ed: Editor): Promise<boolean> {
  if (!ed.state.account) return true;
  const check = await checkPattern();
  if (check.ok) return true;
  ed.openDialog({ type: "room", check, local: room.get()?.local ?? !navigator.onLine });
  return false;
}

/** The same, answered at once from the room as last worked out — before a file picker, which must open in the click. */
export function patternFitsNow(ed: Editor): boolean {
  const r = room.get();
  if (!ed.state.account || !r) return true;
  const check = canAddPattern(r);
  if (check.ok) return true;
  ed.openDialog({ type: "room", check, local: r.local });
  return false;
}
