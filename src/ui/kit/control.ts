import { cx } from "./cx";
import s from "./field.module.css";

/** sm: the editor's side panel, dense rows · md: pages, dialogs · lg: phones and tablets (a touch target). */
export type ControlSize = "sm" | "md" | "lg";

/** The longest a typed name may be when a field says nothing else: core/text/limits NAME (B68 §12; a test keeps them equal). */
export const TEXT_MAX = 50;

/** The look of a text input or select, for a control that isn't one of the kit's (a <textarea>, an <input type=date>). */
export function controlClass(size: ControlSize = "sm") {
  return cx(s.control, size !== "sm" && s[size]);
}


/** A label with its control inside (`<label className={fieldClass}>Name<input …/></label>`): a dense column. */
export const fieldClass = s.field;
