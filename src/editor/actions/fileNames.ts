import type { Pattern } from "@/core/pattern/types";

/** A pattern file's extension. */
export const PATTERN_EXT = "xbird";
/** A pattern's name made safe for a file name. */
export const safeName = (p: Pick<Pattern, "name">) => (p.name || "pattern").replace(/[^\p{L}\p{N}\- ]+/gu, "").trim().replace(/\s+/g, "-") || "pattern";
