/*
 * Before the installed app downloads the pictures (B68 §15.3 P4, B69 M8 and D4): asked when what's missing is big, or
 * the connection is metered; the answer is kept for this account on this device.
 */

export type PictureChoice = "now" | "wifi" | "opened";

/** Over this much still to come, the person is asked. */
export const ASK_OVER = 200 * 1024 * 1024;

export function pictureStep(o: { bytes: number; metered: boolean; choice: PictureChoice | undefined }): "download" | "ask" | "wait" | "skip" {
  if (o.bytes <= 0) return "download";
  if (o.choice === "now") return "download";
  if (o.choice === "opened") return "skip";
  if (o.choice === "wifi") return o.metered ? "wait" : "download";
  return o.metered || o.bytes > ASK_OVER ? "ask" : "download";
}

type Connection = { saveData?: boolean; type?: string; addEventListener?: (t: "change", f: () => void) => void };
export const connection = (): Connection | undefined => (typeof navigator === "undefined" ? undefined : (navigator as { connection?: Connection }).connection);
/** Data saver on, or on a mobile network (where the browser says; desktops don't, and count as unmetered). */
export const metered = () => !!connection()?.saveData || connection()?.type === "cellular";

/** Room left for this site, bytes; unlimited when the browser can't say. */
export async function room(): Promise<number> {
  try {
    const e = await navigator.storage?.estimate?.();
    // a tenth left free: the records and patterns still have to be written
    return e?.quota ? Math.max(0, e.quota * 0.9 - (e.usage ?? 0)) : Infinity;
  } catch {
    return Infinity;
  }
}
