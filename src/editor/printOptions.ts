import { normalizePrint, type PrintOptions } from "@/core/formats/pdf/printOptions";
import { local } from "@/core/storageKey";

/*
 * The Print dialog's settings (SPEC §15.10c), remembered per browser — not in the pattern, so .xbird files don't
 * change.
 */
const KEY = "printOptions";

export function loadPrintOptions(): PrintOptions {
  try {
    return normalizePrint(JSON.parse(local.get(KEY) || "null"));
  } catch {
    return normalizePrint(null);
  }
}

export function savePrintOptions(o: PrintOptions) {
  try {
    local.set(KEY, JSON.stringify(o));
  } catch {
    // private window or storage full: just not remembered
  }
}
