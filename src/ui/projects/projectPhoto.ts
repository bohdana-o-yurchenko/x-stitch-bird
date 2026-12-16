import { uploadProjectPhoto } from "@/editor/projects";
import { pickFile } from "@/platform/files";
import { PICTURE_ACCEPT } from "@/platform/pictures";
import { showRoom } from "../common/RoomDialog";

/** A kit's photo picked and kept in the account; its id, or null (said why with `onError`). */
export async function pickProjectPhoto(onError: (text: string) => void, t: (k: string, v?: Record<string, number>) => string): Promise<string | null> {
  const file = await pickFile(PICTURE_ACCEPT);
  return file ? keepProjectPhoto(file, onError, t) : null;
}

/** A kit's photo (picked or pasted, B54) kept in the account; its id, or null (said why with `onError`). */
export async function keepProjectPhoto(file: File, onError: (text: string) => void, t: (k: string, v?: Record<string, number>) => string): Promise<string | null> {
  const r = await uploadProjectPhoto(file);
  if (r && "id" in r) return r.id;
  // no room: the same dialog as everywhere (QW5)
  if (r) showRoom({ ok: false, reason: "space", used: r.used, max: r.max, size: r.size ?? file.size });
  else onError(t("photoFailed"));
  return null;
}
