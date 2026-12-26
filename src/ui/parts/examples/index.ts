import type { ComponentType } from "react";
import { ButtonExample } from "./Button";
import { CalendarExample } from "./Calendar";
import { CheckExample } from "./Check";
import { ChipExample } from "./Chip";
import { ChoiceExample } from "./Choice";
import { ChoicesExample } from "./Choices";
import { FieldExample } from "./Field";
import { IconExample } from "./Icon";
import { IconButtonExample } from "./IconButton";
import { KeyIconExample } from "./KeyIcon";
import { SourcePickExample } from "./SourcePick";
import { SpinnerExample } from "./Spinner";
import { StepperExample } from "./Stepper";
import { SwatchExample } from "./Swatch";
import { TabsExample } from "./Tabs";
import { TagExample } from "./Tag";
import { TextFieldExample } from "./TextField";

/** The parts shown on /dev/parts, by the canvas's name: a file here for each, all its states as on its "…-states" board. */
export const EXAMPLES: Record<string, ComponentType> = {
  Button: ButtonExample,
  Calendar: CalendarExample,
  Check: CheckExample,
  Chip: ChipExample,
  Choice: ChoiceExample,
  Choices: ChoicesExample,
  Field: FieldExample,
  Icon: IconExample,
  IconButton: IconButtonExample,
  KeyIcon: KeyIconExample,
  SourcePick: SourcePickExample,
  Spinner: SpinnerExample,
  Stepper: StepperExample,
  Swatch: SwatchExample,
  Tabs: TabsExample,
  Tag: TagExample,
  TextField: TextFieldExample,
};
