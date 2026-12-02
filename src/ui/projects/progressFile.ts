import { readKeeperProgress, readXrestykyProgress, type ImportedProgress } from "@/core/projects/progressFiles";
import { gunzipText, pickFile } from "@/platform/files";

/** The progress files other apps keep (SPEC §15.81): Хрестики's .opgz, Pattern Keeper's .pk_progress. */
export const PROGRESS_FILES = ".opgz,.pk_progress";

/** Another app's progress, told apart by content (gzip: Хрестики; else Pattern Keeper); throws when it's neither. */
export async function readProgressFile(f: File): Promise<ImportedProgress> {
  const head = new Uint8Array(await f.slice(0, 2).arrayBuffer());
  return head[0] === 0x1f && head[1] === 0x8b ? readXrestykyProgress(await gunzipText(f)) : readKeeperProgress(new Uint8Array(await f.arrayBuffer()), f.name);
}

/** One picked and read: null when none was picked; "failed" when it couldn't be read. */
export async function pickProgress(): Promise<ImportedProgress | "failed" | null> {
  const f = await pickFile(PROGRESS_FILES);
  if (!f) return null;
  try {
    return await readProgressFile(f);
  } catch {
    return "failed";
  }
}
