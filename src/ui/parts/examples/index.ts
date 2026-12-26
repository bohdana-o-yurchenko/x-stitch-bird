import type { ComponentType } from "react";
import { BirdExample } from "./Bird";
import { BottomNavExample } from "./BottomNav";
import { BrandFieldExample } from "./BrandField";
import { ButtonExample } from "./Button";
import { CalendarExample } from "./Calendar";
import { CardExample } from "./Card";
import { CheckExample } from "./Check";
import { ChipExample } from "./Chip";
import { ChoiceExample } from "./Choice";
import { ChoicesExample } from "./Choices";
import { DialogExample } from "./Dialog";
import { DisclosureExample } from "./Disclosure";
import { FieldExample } from "./Field";
import { HelpLinkExample } from "./HelpLink";
import { IconExample } from "./Icon";
import { IconButtonExample } from "./IconButton";
import { InlineNameExample } from "./InlineName";
import { InlineTextExample } from "./InlineText";
import { KeyIconExample } from "./KeyIcon";
import { LogoExample } from "./Logo";
import { MatchMeterExample } from "./MatchMeter";
import { MenuExample } from "./Menu";
import { MeterExample } from "./Meter";
import { MoreMenuExample } from "./MoreMenu";
import { NoticeExample } from "./Notice";
import { PickListExample } from "./PickList";
import { PlaceholderExample } from "./Placeholder";
import { PopoverExample } from "./Popover";
import { PreviewExample } from "./Preview";
import { SheetExample } from "./Sheet";
import { SourceChipExample } from "./SourceChip";
import { SourcePickExample } from "./SourcePick";
import { SpinnerExample } from "./Spinner";
import { StepperExample } from "./Stepper";
import { StockMeterExample } from "./StockMeter";
import { SwatchExample } from "./Swatch";
import { TabsExample } from "./Tabs";
import { TagExample } from "./Tag";
import { TextFieldExample } from "./TextField";
import { ToastExample } from "./Toast";
import { TooltipExample } from "./Tooltip";
import { TopBarExample } from "./TopBar";
import { TreeExample } from "./Tree";

/** The parts shown on /dev/parts, by the canvas's name: a file here for each, all its states as on its "…-states" board. */
export const EXAMPLES: Record<string, ComponentType> = {
  Bird: BirdExample,
  BottomNav: BottomNavExample,
  BrandField: BrandFieldExample,
  Button: ButtonExample,
  Calendar: CalendarExample,
  Card: CardExample,
  Check: CheckExample,
  Chip: ChipExample,
  Choice: ChoiceExample,
  Choices: ChoicesExample,
  Dialog: DialogExample,
  Disclosure: DisclosureExample,
  Field: FieldExample,
  HelpLink: HelpLinkExample,
  Icon: IconExample,
  IconButton: IconButtonExample,
  InlineName: InlineNameExample,
  InlineText: InlineTextExample,
  KeyIcon: KeyIconExample,
  Logo: LogoExample,
  MatchMeter: MatchMeterExample,
  Menu: MenuExample,
  Meter: MeterExample,
  MoreMenu: MoreMenuExample,
  Notice: NoticeExample,
  PickList: PickListExample,
  Placeholder: PlaceholderExample,
  Popover: PopoverExample,
  Preview: PreviewExample,
  Sheet: SheetExample,
  SourceChip: SourceChipExample,
  SourcePick: SourcePickExample,
  Spinner: SpinnerExample,
  Stepper: StepperExample,
  StockMeter: StockMeterExample,
  Swatch: SwatchExample,
  Tabs: TabsExample,
  Tag: TagExample,
  TextField: TextFieldExample,
  Toast: ToastExample,
  Tooltip: TooltipExample,
  TopBar: TopBarExample,
  Tree: TreeExample,
};
