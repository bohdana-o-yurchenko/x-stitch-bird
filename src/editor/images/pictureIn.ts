import { decodablePicture, FORMAT_NAMES, PictureFormatError } from "@/platform/pictures";
import type { Editor } from "../createEditor";

/**
 * A picture brought into the editor (a photo window, the image behind the chart, a picture to turn into a pattern),
 * as every browser shows it (quick wins QW3) — or null, said: which format this browser can't read, else that it
 * isn't a picture it can read.
 */
export async function pictureIn(ed: Editor, f: File): Promise<File | null> {
  try {
    return await decodablePicture(f);
  } catch (e) {
    if (e instanceof PictureFormatError && e.format) ed.toast("toasts.pictureFormat", { format: FORMAT_NAMES[e.format] });
    else ed.toast("toasts.badImage");
    return null;
  }
}
