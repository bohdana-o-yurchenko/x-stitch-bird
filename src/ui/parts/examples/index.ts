import type { ComponentType } from "react";
import { ButtonExample } from "./Button";
import { CalendarExample } from "./Calendar";
import { CheckExample } from "./Check";
import { ChipExample } from "./Chip";
import { ChoiceExample } from "./Choice";
import { ChoicesExample } from "./Choices";
import { DialogExample } from "./Dialog";
import { FieldExample } from "./Field";
import { HelpLinkExample } from "./HelpLink";
import { IconExample } from "./Icon";
import { IconButtonExample } from "./IconButton";
import { KeyIconExample } from "./KeyIcon";
import { MenuExample } from "./Menu";
import { MoreMenuExample } from "./MoreMenu";
import { PopoverExample } from "./Popover";
import { SheetExample } from "./Sheet";
import { SourcePickExample } from "./SourcePick";
import { SpinnerExample } from "./Spinner";
import { StepperExample } from "./Stepper";
import { SwatchExample } from "./Swatch";
import { TabsExample } from "./Tabs";
import { TagExample } from "./Tag";
import { TextFieldExample } from "./TextField";
import { ToastExample } from "./Toast";
import { TooltipExample } from "./Tooltip";

/** The parts shown on /dev/parts, by the canvas's name: a file here for each, all its states as on its "…-states" board. */
export const EXAMPLES: Record<string, ComponentType> = {
  Button: ButtonExample,
  Calendar: CalendarExample,
  Check: CheckExample,
  Chip: ChipExample,
  Choice: ChoiceExample,
  Choices: ChoicesExample,
  Dialog: DialogExample,
  Field: FieldExample,
  HelpLink: HelpLinkExample,
  Icon: IconExample,
  IconButton: IconButtonExample,
  KeyIcon: KeyIconExample,
  Menu: MenuExample,
  MoreMenu: MoreMenuExample,
  Popover: PopoverExample,
  Sheet: SheetExample,
  SourcePick: SourcePickExample,
  Spinner: SpinnerExample,
  Stepper: StepperExample,
  Swatch: SwatchExample,
  Tabs: TabsExample,
  Tag: TagExample,
  TextField: TextFieldExample,
  Toast: ToastExample,
  Tooltip: TooltipExample,
};
