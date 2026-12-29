import { BirdPlay } from "./Bird";
import { BottomNavPlay } from "./BottomNav";
import { ButtonPlay } from "./Button";
import { CalendarPlay } from "./Calendar";
import { CardPlay } from "./Card";
import { CheckPlay } from "./Check";
import { ChipPlay } from "./Chip";
import { ChoicePlay } from "./Choice";
import { ChoicesPlay } from "./Choices";
import { DialogPlay } from "./Dialog";
import { DisclosurePlay } from "./Disclosure";
import { FieldPlay } from "./Field";
import { IconPlay } from "./Icon";
import { IconButtonPlay } from "./IconButton";
import { KeyFormPlay } from "./KeyForm";
import { ListRowPlay } from "./ListRow";
import { LogoPlay } from "./Logo";
import { MatchMeterPlay } from "./MatchMeter";
import { MenuPlay } from "./Menu";
import { MeterPlay } from "./Meter";
import { MoreMenuPlay } from "./MoreMenu";
import { NoticePlay } from "./Notice";
import { PickListPlay } from "./PickList";
import { PlaceholderPlay } from "./Placeholder";
import { PopoverPlay } from "./Popover";
import { PreviewPlay } from "./Preview";
import { SheetPlay } from "./Sheet";
import { SourceChipPlay } from "./SourceChip";
import { SpinnerPlay } from "./Spinner";
import { StepperPlay } from "./Stepper";
import { StockMeterPlay } from "./StockMeter";
import { SwatchPlay } from "./Swatch";
import { TabsPlay } from "./Tabs";
import { TagPlay } from "./Tag";
import { TextFieldPlay } from "./TextField";
import { ToastPlay } from "./Toast";
import { TooltipPlay } from "./Tooltip";
import { TopBarPlay } from "./TopBar";
import { TreePlay } from "./Tree";
import type { Play } from "./play";

/** The playground of each part on /dev/parts, by its name. */
export const PLAYS: Record<string, Play> = {
  Bird: BirdPlay,
  BottomNav: BottomNavPlay,
  Button: ButtonPlay,
  Calendar: CalendarPlay,
  Card: CardPlay,
  Check: CheckPlay,
  Chip: ChipPlay,
  Choice: ChoicePlay,
  Choices: ChoicesPlay,
  Dialog: DialogPlay,
  Disclosure: DisclosurePlay,
  Field: FieldPlay,
  Icon: IconPlay,
  IconButton: IconButtonPlay,
  KeyForm: KeyFormPlay,
  ListRow: ListRowPlay,
  Logo: LogoPlay,
  MatchMeter: MatchMeterPlay,
  Menu: MenuPlay,
  Meter: MeterPlay,
  MoreMenu: MoreMenuPlay,
  Notice: NoticePlay,
  PickList: PickListPlay,
  Placeholder: PlaceholderPlay,
  Popover: PopoverPlay,
  Preview: PreviewPlay,
  Sheet: SheetPlay,
  SourceChip: SourceChipPlay,
  Spinner: SpinnerPlay,
  Stepper: StepperPlay,
  StockMeter: StockMeterPlay,
  Swatch: SwatchPlay,
  Tabs: TabsPlay,
  Tag: TagPlay,
  TextField: TextFieldPlay,
  Toast: ToastPlay,
  Tooltip: TooltipPlay,
  TopBar: TopBarPlay,
  Tree: TreePlay,
};
