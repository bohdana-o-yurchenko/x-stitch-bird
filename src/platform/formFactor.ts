import { formFactorFrom, PHONE_QUERY, TABLET_QUERY, type FormFactor } from "@/core/nav/formFactor";

/** The device class now (the browser's media queries); laptop where there are none (the server). */
export function formFactor(): FormFactor {
  return typeof matchMedia === "undefined" ? "laptop" : formFactorFrom((q) => matchMedia(q).matches);
}

/** Calls `changed` when the class may have changed (a window resized, a tablet split, a phone turned). */
export function watchFormFactor(changed: () => void): () => void {
  const media = [matchMedia(PHONE_QUERY), matchMedia(TABLET_QUERY)];
  for (const m of media) m.addEventListener("change", changed);
  return () => {
    for (const m of media) m.removeEventListener("change", changed);
  };
}
