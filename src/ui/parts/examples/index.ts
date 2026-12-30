import type { ComponentType } from "react";
import { AccountPanelExample } from "./AccountPanel";
import { AmountRowExample } from "./AmountRow";
import { AppBrandExample } from "./AppBrand";
import { AppMenuExample } from "./AppMenu";
import { BirdExample } from "./Bird";
import { BottomNavExample } from "./BottomNav";
import { BrandFieldExample } from "./BrandField";
import { ButtonExample } from "./Button";
import { BuyButtonsExample } from "./BuyButtons";
import { CalendarExample } from "./Calendar";
import { CardExample } from "./Card";
import { CheckExample } from "./Check";
import { CheckListExample } from "./CheckList";
import { ChipExample } from "./Chip";
import { ChoiceExample } from "./Choice";
import { ChoicesExample } from "./Choices";
import { ColourCellExample } from "./ColourCell";
import { ColourTableExample } from "./ColourTable";
import { DeviceRowExample } from "./DeviceRow";
import { DialogExample } from "./Dialog";
import { DisclosureExample } from "./Disclosure";
import { FactsExample } from "./Facts";
import { FieldExample } from "./Field";
import { FiguresExample } from "./Figures";
import { FocusRowExample } from "./FocusRow";
import { GetRowExample } from "./GetRow";
import { GraphExample } from "./Graph";
import { GroupExample } from "./Group";
import { GroupNavExample } from "./GroupNav";
import { HelpLinkExample } from "./HelpLink";
import { HuePickerExample } from "./HuePicker";
import { IconButtonExample } from "./IconButton";
import { IconExample } from "./Icon";
import { InlineNameExample } from "./InlineName";
import { InlineTextExample } from "./InlineText";
import { KeyFormExample } from "./KeyForm";
import { KeyIconExample } from "./KeyIcon";
import { KeyRowExample } from "./KeyRow";
import { LinkRowExample } from "./LinkRow";
import { ListHeadExample } from "./ListHead";
import { ListPageExample } from "./ListPage";
import { ListRowExample } from "./ListRow";
import { LogoExample } from "./Logo";
import { LogTodayExample } from "./LogToday";
import { MatchMeterExample } from "./MatchMeter";
import { MaterialPanelExample } from "./MaterialPanel";
import { MaterialTileExample } from "./MaterialTile";
import { MenuExample } from "./Menu";
import { MeterExample } from "./Meter";
import { MoreMenuExample } from "./MoreMenu";
import { NewPatternExample } from "./NewPattern";
import { NoteSignExample } from "./NoteSign";
import { NoticeExample } from "./Notice";
import { NowToolExample } from "./NowTool";
import { OrderButtonExample } from "./OrderButton";
import { OwnStockExample } from "./OwnStock";
import { PageBarExample } from "./PageBar";
import { PickListExample } from "./PickList";
import { PlaceholderExample } from "./Placeholder";
import { PlanCardExample } from "./PlanCard";
import { DayRowExample } from "./DayRow";
import { MirrorFromExample } from "./MirrorFrom";
import { MonthPicturesExample } from "./MonthPictures";
import { PeriodBarExample } from "./PeriodBar";
import { PeriodGraphExample } from "./PeriodGraph";
import { StatsPanelExample } from "./StatsPanel";
import { PopoverExample } from "./Popover";
import { PreviewExample } from "./Preview";
import { ProjectLineExample } from "./ProjectLine";
import { QuickFiltersExample } from "./QuickFilters";
import { ReadinessStripExample } from "./ReadinessStrip";
import { SheetExample } from "./Sheet";
import { ShortcutsExample } from "./Shortcuts";
import { SidePanelExample } from "./SidePanel";
import { SourceChipExample } from "./SourceChip";
import { SourcePickExample } from "./SourcePick";
import { SpecialDiagramExample } from "./SpecialDiagram";
import { SpinnerExample } from "./Spinner";
import { StateCellExample } from "./StateCell";
import { StatusSelectExample } from "./StatusSelect";
import { StatusSignExample } from "./StatusSign";
import { StepperExample } from "./Stepper";
import { StockMeterExample } from "./StockMeter";
import { StockRowExample } from "./StockRow";
import { SwatchExample } from "./Swatch";
import { SymbolPickExample } from "./SymbolPick";
import { SyncBadgeExample } from "./SyncBadge";
import { SyncPanelExample } from "./SyncPanel";
import { SelectExample } from "./Select";
import { TabsExample } from "./Tabs";
import { TagExample } from "./Tag";
import { TextFieldExample } from "./TextField";
import { ThemePickExample } from "./ThemePick";
import { TileExample } from "./Tile";
import { ToastExample } from "./Toast";
import { ToolBarExample } from "./ToolBar";
import { TooltipExample } from "./Tooltip";
import { TopBarExample } from "./TopBar";
import { TopCardExample } from "./TopCard";
import { TreeExample } from "./Tree";
import { UsesListExample } from "./UsesList";
import { ZoomExample } from "./Zoom";

/** The parts shown on /dev/parts, by the canvas's name: a file here for each, all its states as on its "…-states" board. */
export const EXAMPLES: Record<string, ComponentType> = {
  AccountPanel: AccountPanelExample,
  AmountRow: AmountRowExample,
  AppBrand: AppBrandExample,
  AppMenu: AppMenuExample,
  Bird: BirdExample,
  BottomNav: BottomNavExample,
  BrandField: BrandFieldExample,
  Button: ButtonExample,
  BuyButtons: BuyButtonsExample,
  Calendar: CalendarExample,
  Card: CardExample,
  Check: CheckExample,
  CheckList: CheckListExample,
  Chip: ChipExample,
  Choice: ChoiceExample,
  Choices: ChoicesExample,
  ColourCell: ColourCellExample,
  ColourTable: ColourTableExample,
  DeviceRow: DeviceRowExample,
  Dialog: DialogExample,
  Disclosure: DisclosureExample,
  Facts: FactsExample,
  Field: FieldExample,
  Figures: FiguresExample,
  FocusRow: FocusRowExample,
  GetRow: GetRowExample,
  Graph: GraphExample,
  Group: GroupExample,
  GroupNav: GroupNavExample,
  HelpLink: HelpLinkExample,
  HuePicker: HuePickerExample,
  Icon: IconExample,
  IconButton: IconButtonExample,
  InlineName: InlineNameExample,
  InlineText: InlineTextExample,
  KeyForm: KeyFormExample,
  KeyIcon: KeyIconExample,
  KeyRow: KeyRowExample,
  LinkRow: LinkRowExample,
  ListHead: ListHeadExample,
  ListPage: ListPageExample,
  ListRow: ListRowExample,
  Logo: LogoExample,
  LogToday: LogTodayExample,
  MatchMeter: MatchMeterExample,
  MaterialPanel: MaterialPanelExample,
  MaterialTile: MaterialTileExample,
  Menu: MenuExample,
  Meter: MeterExample,
  MoreMenu: MoreMenuExample,
  NewPattern: NewPatternExample,
  NoteSign: NoteSignExample,
  Notice: NoticeExample,
  NowTool: NowToolExample,
  OrderButton: OrderButtonExample,
  OwnStock: OwnStockExample,
  PageBar: PageBarExample,
  PickList: PickListExample,
  Placeholder: PlaceholderExample,
  PlanCard: PlanCardExample,
  DayRow: DayRowExample,
  MirrorFrom: MirrorFromExample,
  MonthPictures: MonthPicturesExample,
  PeriodBar: PeriodBarExample,
  PeriodGraph: PeriodGraphExample,
  StatsPanel: StatsPanelExample,
  Popover: PopoverExample,
  Preview: PreviewExample,
  ProjectLine: ProjectLineExample,
  QuickFilters: QuickFiltersExample,
  ReadinessStrip: ReadinessStripExample,
  Sheet: SheetExample,
  Shortcuts: ShortcutsExample,
  SidePanel: SidePanelExample,
  SourceChip: SourceChipExample,
  SourcePick: SourcePickExample,
  SpecialDiagram: SpecialDiagramExample,
  Spinner: SpinnerExample,
  StateCell: StateCellExample,
  StatusSelect: StatusSelectExample,
  StatusSign: StatusSignExample,
  Stepper: StepperExample,
  StockMeter: StockMeterExample,
  StockRow: StockRowExample,
  Swatch: SwatchExample,
  SymbolPick: SymbolPickExample,
  SyncBadge: SyncBadgeExample,
  SyncPanel: SyncPanelExample,
  Select: SelectExample,
  Tabs: TabsExample,
  Tag: TagExample,
  TextField: TextFieldExample,
  ThemePick: ThemePickExample,
  Tile: TileExample,
  Toast: ToastExample,
  ToolBar: ToolBarExample,
  Tooltip: TooltipExample,
  TopBar: TopBarExample,
  TopCard: TopCardExample,
  Tree: TreeExample,
  UsesList: UsesListExample,
  Zoom: ZoomExample,
};
