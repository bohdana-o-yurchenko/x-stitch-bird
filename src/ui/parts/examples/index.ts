import type { ComponentType } from "react";
import { AppBrandExample } from "./AppBrand";
import { AppMenuExample } from "./AppMenu";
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
import { DeviceRowExample } from "./DeviceRow";
import { DialogExample } from "./Dialog";
import { DisclosureExample } from "./Disclosure";
import { FactsExample } from "./Facts";
import { FieldExample } from "./Field";
import { FiguresExample } from "./Figures";
import { FocusRowExample } from "./FocusRow";
import { GraphExample } from "./Graph";
import { GroupExample } from "./Group";
import { HelpLinkExample } from "./HelpLink";
import { IconExample } from "./Icon";
import { IconButtonExample } from "./IconButton";
import { InlineNameExample } from "./InlineName";
import { InlineTextExample } from "./InlineText";
import { KeyIconExample } from "./KeyIcon";
import { LinkRowExample } from "./LinkRow";
import { ListHeadExample } from "./ListHead";
import { ListRowExample } from "./ListRow";
import { LogTodayExample } from "./LogToday";
import { LogoExample } from "./Logo";
import { MatchMeterExample } from "./MatchMeter";
import { MenuExample } from "./Menu";
import { MeterExample } from "./Meter";
import { MoreMenuExample } from "./MoreMenu";
import { NoticeExample } from "./Notice";
import { PageBarExample } from "./PageBar";
import { PickListExample } from "./PickList";
import { PlaceholderExample } from "./Placeholder";
import { PopoverExample } from "./Popover";
import { PreviewExample } from "./Preview";
import { ProjectLineExample } from "./ProjectLine";
import { SheetExample } from "./Sheet";
import { SidePanelExample } from "./SidePanel";
import { SourceChipExample } from "./SourceChip";
import { SourcePickExample } from "./SourcePick";
import { SpinnerExample } from "./Spinner";
import { StatusSelectExample } from "./StatusSelect";
import { StatusSignExample } from "./StatusSign";
import { StepperExample } from "./Stepper";
import { StockMeterExample } from "./StockMeter";
import { SwatchExample } from "./Swatch";
import { SyncBadgeExample } from "./SyncBadge";
import { SyncPanelExample } from "./SyncPanel";
import { TabsExample } from "./Tabs";
import { TagExample } from "./Tag";
import { TextFieldExample } from "./TextField";
import { ThemePickExample } from "./ThemePick";
import { TileExample } from "./Tile";
import { ToastExample } from "./Toast";
import { TooltipExample } from "./Tooltip";
import { TopBarExample } from "./TopBar";
import { TopCardExample } from "./TopCard";
import { TreeExample } from "./Tree";
import { UsesListExample } from "./UsesList";
import { ZoomExample } from "./Zoom";

/** The parts shown on /dev/parts, by the canvas's name: a file here for each, all its states as on its "…-states" board. */
export const EXAMPLES: Record<string, ComponentType> = {
  AppBrand: AppBrandExample,
  AppMenu: AppMenuExample,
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
  DeviceRow: DeviceRowExample,
  Dialog: DialogExample,
  Disclosure: DisclosureExample,
  Facts: FactsExample,
  Field: FieldExample,
  Figures: FiguresExample,
  FocusRow: FocusRowExample,
  Graph: GraphExample,
  Group: GroupExample,
  HelpLink: HelpLinkExample,
  Icon: IconExample,
  IconButton: IconButtonExample,
  InlineName: InlineNameExample,
  InlineText: InlineTextExample,
  KeyIcon: KeyIconExample,
  LinkRow: LinkRowExample,
  ListHead: ListHeadExample,
  ListRow: ListRowExample,
  LogToday: LogTodayExample,
  Logo: LogoExample,
  MatchMeter: MatchMeterExample,
  Menu: MenuExample,
  Meter: MeterExample,
  MoreMenu: MoreMenuExample,
  Notice: NoticeExample,
  PageBar: PageBarExample,
  PickList: PickListExample,
  Placeholder: PlaceholderExample,
  Popover: PopoverExample,
  Preview: PreviewExample,
  ProjectLine: ProjectLineExample,
  Sheet: SheetExample,
  SidePanel: SidePanelExample,
  SourceChip: SourceChipExample,
  SourcePick: SourcePickExample,
  Spinner: SpinnerExample,
  StatusSelect: StatusSelectExample,
  StatusSign: StatusSignExample,
  Stepper: StepperExample,
  StockMeter: StockMeterExample,
  Swatch: SwatchExample,
  SyncBadge: SyncBadgeExample,
  SyncPanel: SyncPanelExample,
  Tabs: TabsExample,
  Tag: TagExample,
  TextField: TextFieldExample,
  ThemePick: ThemePickExample,
  Tile: TileExample,
  Toast: ToastExample,
  Tooltip: TooltipExample,
  TopBar: TopBarExample,
  TopCard: TopCardExample,
  Tree: TreeExample,
  UsesList: UsesListExample,
  Zoom: ZoomExample,
};
