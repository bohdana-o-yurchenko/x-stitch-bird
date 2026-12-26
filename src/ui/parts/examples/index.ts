import type { ComponentType } from "react";
import { ButtonExample } from "./Button";
import { CalendarExample } from "./Calendar";
import { ChipExample } from "./Chip";
import { FieldExample } from "./Field";
import { IconExample } from "./Icon";
import { IconButtonExample } from "./IconButton";
import { KeyIconExample } from "./KeyIcon";
import { SpinnerExample } from "./Spinner";
import { StepperExample } from "./Stepper";
import { SwatchExample } from "./Swatch";
import { TagExample } from "./Tag";
import { TextFieldExample } from "./TextField";

/** The parts shown on /dev/parts, by the canvas's name: a file here for each, all its states as on its "…-states" board. */
export const EXAMPLES: Record<string, ComponentType> = {
  Button: ButtonExample,
  Calendar: CalendarExample,
  Chip: ChipExample,
  Field: FieldExample,
  Icon: IconExample,
  IconButton: IconButtonExample,
  KeyIcon: KeyIconExample,
  Spinner: SpinnerExample,
  Stepper: StepperExample,
  Swatch: SwatchExample,
  Tag: TagExample,
  TextField: TextFieldExample,
};
