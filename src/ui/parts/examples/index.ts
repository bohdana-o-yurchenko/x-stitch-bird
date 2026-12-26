import type { ComponentType } from "react";
import { ButtonExample } from "./Button";
import { ChipExample } from "./Chip";
import { IconExample } from "./Icon";
import { IconButtonExample } from "./IconButton";
import { SpinnerExample } from "./Spinner";
import { SwatchExample } from "./Swatch";
import { TagExample } from "./Tag";

/** The parts shown on /dev/parts, by the canvas's name: a file here for each, all its states as on its "…-states" board. */
export const EXAMPLES: Record<string, ComponentType> = {
  Button: ButtonExample,
  Chip: ChipExample,
  Icon: IconExample,
  IconButton: IconButtonExample,
  Spinner: SpinnerExample,
  Swatch: SwatchExample,
  Tag: TagExample,
};
