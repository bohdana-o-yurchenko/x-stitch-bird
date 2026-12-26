import type { ComponentType } from "react";
import { ButtonExample } from "./Button";

/** The parts shown on /dev/parts, by the canvas's name: a file here for each, all its states as on its "…-states" board. */
export const EXAMPLES: Record<string, ComponentType> = {
  Button: ButtonExample,
};
