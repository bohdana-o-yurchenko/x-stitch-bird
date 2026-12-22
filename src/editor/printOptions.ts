import { normalizePrint, type PrintOptions } from "@/core/formats/pdf/printOptions";
import { readStored, writeStored } from "@/core/storedJson";

/*
 * The Print dialog's settings (SPEC §15.10c), remembered per browser — not in the pattern, so .xbird files don't
 * change.
 */
const KEY = "printOptions";

export const loadPrintOptions = (): PrintOptions => readStored(KEY, normalizePrint);

export const savePrintOptions = (o: PrintOptions) => writeStored(KEY, o);
