"use client";

import { NewPatternView } from "./NewPatternView";
import { useEditorNewPattern, useNewPattern, type NewPatternProps } from "./useNewPattern";

/**
 * New pattern (SPEC §9.3, §15.63, §15.64, §15.67): wide, two columns. On the left the name and size (with the finished
 * size on the fabric chosen on the right), then the presets — Simple, Everything, Like this pattern (its key and settings), your own — and Save as
 * preset. On the right, always there and always editable, what the pattern uses (PatternUsesForm) — its fabric too, so
 * a preset keeps it — all of it in view;
 * what sits under each row of modes keeps one height, so changing it never moves the dialog. It opens on the preset
 * last used.
 */
export function NewPatternDialog({ onClose }: { onClose: () => void }) {
  return <NewPatternForm {...useEditorNewPattern()} onClose={onClose} />;
}

/** The same, on the patterns page: no pattern open, so no key of its own to start from — and no editor around it. */
export function NewPatternForm(props: NewPatternProps) {
  const vm = useNewPattern(props);
  return <NewPatternView {...vm} onClose={props.onClose} />;
}
