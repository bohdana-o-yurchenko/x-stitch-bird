import { AccountPanelPlay } from "./AccountPanel";
import { AmountRowPlay } from "./AmountRow";
import { AppBrandPlay } from "./AppBrand";
import { AppMenuPlay } from "./AppMenu";
import { BirdPlay } from "./Bird";
import { BottomNavPlay } from "./BottomNav";
import { BrandFieldPlay } from "./BrandField";
import { ButtonPlay } from "./Button";
import { BuyButtonsPlay } from "./BuyButtons";
import { CalendarPlay } from "./Calendar";
import { CardPlay } from "./Card";
import { CheckPlay } from "./Check";
import { CheckListPlay } from "./CheckList";
import { ChipPlay } from "./Chip";
import { ChoicePlay } from "./Choice";
import { ChoicesPlay } from "./Choices";
import { ColourCellPlay } from "./ColourCell";
import { ColourTablePlay } from "./ColourTable";
import { DayRowPlay } from "./DayRow";
import { DeviceRowPlay } from "./DeviceRow";
import { DialogPlay } from "./Dialog";
import { DisclosurePlay } from "./Disclosure";
import { FactsPlay } from "./Facts";
import { FieldPlay } from "./Field";
import { FiguresPlay } from "./Figures";
import { FocusRowPlay } from "./FocusRow";
import { GetRowPlay } from "./GetRow";
import { GraphPlay } from "./Graph";
import { GroupPlay } from "./Group";
import { GroupNavPlay } from "./GroupNav";
import { HelpLinkPlay } from "./HelpLink";
import { HuePickerPlay } from "./HuePicker";
import { IconPlay } from "./Icon";
import { IconButtonPlay } from "./IconButton";
import { InlineNamePlay } from "./InlineName";
import { InlineTextPlay } from "./InlineText";
import { KeyFormPlay } from "./KeyForm";
import { KeyIconPlay } from "./KeyIcon";
import { KeyRowPlay } from "./KeyRow";
import { LinkRowPlay } from "./LinkRow";
import { ListHeadPlay } from "./ListHead";
import { ListPagePlay } from "./ListPage";
import { ListRowPlay } from "./ListRow";
import { LogTodayPlay } from "./LogToday";
import { LogoPlay } from "./Logo";
import { MatchMeterPlay } from "./MatchMeter";
import { MaterialPanelPlay } from "./MaterialPanel";
import { MaterialTilePlay } from "./MaterialTile";
import { MenuPlay } from "./Menu";
import { MeterPlay } from "./Meter";
import { MirrorFromPlay } from "./MirrorFrom";
import { MonthPicturesPlay } from "./MonthPictures";
import { MoreMenuPlay } from "./MoreMenu";
import { NewPatternPlay } from "./NewPattern";
import { NoteSignPlay } from "./NoteSign";
import { NoticePlay } from "./Notice";
import { NowToolPlay } from "./NowTool";
import { OrderButtonPlay } from "./OrderButton";
import { OwnStockPlay } from "./OwnStock";
import { PageBarPlay } from "./PageBar";
import { PeriodBarPlay } from "./PeriodBar";
import { PeriodGraphPlay } from "./PeriodGraph";
import { PickListPlay } from "./PickList";
import { PlaceholderPlay } from "./Placeholder";
import { PlanCardPlay } from "./PlanCard";
import { PopoverPlay } from "./Popover";
import { PreviewPlay } from "./Preview";
import { ProjectLinePlay } from "./ProjectLine";
import { QuickFiltersPlay } from "./QuickFilters";
import { ReadinessStripPlay } from "./ReadinessStrip";
import { SheetPlay } from "./Sheet";
import { ShortcutsPlay } from "./Shortcuts";
import { SidePanelPlay } from "./SidePanel";
import { SourceChipPlay } from "./SourceChip";
import { SourcePickPlay } from "./SourcePick";
import { SpecialDiagramPlay } from "./SpecialDiagram";
import { SpinnerPlay } from "./Spinner";
import { StateCellPlay } from "./StateCell";
import { StatsPanelPlay } from "./StatsPanel";
import { StatusSelectPlay } from "./StatusSelect";
import { StatusSignPlay } from "./StatusSign";
import { StepperPlay } from "./Stepper";
import { StockMeterPlay } from "./StockMeter";
import { StockRowPlay } from "./StockRow";
import { SwatchPlay } from "./Swatch";
import { SymbolPickPlay } from "./SymbolPick";
import { SyncBadgePlay } from "./SyncBadge";
import { SyncPanelPlay } from "./SyncPanel";
import { SelectPlay } from "./Select";
import { TabsPlay } from "./Tabs";
import { TagPlay } from "./Tag";
import { TextFieldPlay } from "./TextField";
import { ThemePickPlay } from "./ThemePick";
import { TilePlay } from "./Tile";
import { ToastPlay } from "./Toast";
import { ToolBarPlay } from "./ToolBar";
import { TooltipPlay } from "./Tooltip";
import { TopBarPlay } from "./TopBar";
import { TopCardPlay } from "./TopCard";
import { TreePlay } from "./Tree";
import { UsesListPlay } from "./UsesList";
import { ZoomPlay } from "./Zoom";
import type { Play } from "./play";

/** The playground of each part on /dev/parts, by its name. */
export const PLAYS: Record<string, Play> = {
  AccountPanel: AccountPanelPlay,
  AmountRow: AmountRowPlay,
  AppBrand: AppBrandPlay,
  AppMenu: AppMenuPlay,
  Bird: BirdPlay,
  BottomNav: BottomNavPlay,
  BrandField: BrandFieldPlay,
  Button: ButtonPlay,
  BuyButtons: BuyButtonsPlay,
  Calendar: CalendarPlay,
  Card: CardPlay,
  Check: CheckPlay,
  CheckList: CheckListPlay,
  Chip: ChipPlay,
  Choice: ChoicePlay,
  Choices: ChoicesPlay,
  ColourCell: ColourCellPlay,
  ColourTable: ColourTablePlay,
  DayRow: DayRowPlay,
  DeviceRow: DeviceRowPlay,
  Dialog: DialogPlay,
  Disclosure: DisclosurePlay,
  Facts: FactsPlay,
  Field: FieldPlay,
  Figures: FiguresPlay,
  FocusRow: FocusRowPlay,
  GetRow: GetRowPlay,
  Graph: GraphPlay,
  Group: GroupPlay,
  GroupNav: GroupNavPlay,
  HelpLink: HelpLinkPlay,
  HuePicker: HuePickerPlay,
  Icon: IconPlay,
  IconButton: IconButtonPlay,
  InlineName: InlineNamePlay,
  InlineText: InlineTextPlay,
  KeyForm: KeyFormPlay,
  KeyIcon: KeyIconPlay,
  KeyRow: KeyRowPlay,
  LinkRow: LinkRowPlay,
  ListHead: ListHeadPlay,
  ListPage: ListPagePlay,
  ListRow: ListRowPlay,
  LogToday: LogTodayPlay,
  Logo: LogoPlay,
  MatchMeter: MatchMeterPlay,
  MaterialPanel: MaterialPanelPlay,
  MaterialTile: MaterialTilePlay,
  Menu: MenuPlay,
  Meter: MeterPlay,
  MirrorFrom: MirrorFromPlay,
  MonthPictures: MonthPicturesPlay,
  MoreMenu: MoreMenuPlay,
  NewPattern: NewPatternPlay,
  NoteSign: NoteSignPlay,
  Notice: NoticePlay,
  NowTool: NowToolPlay,
  OrderButton: OrderButtonPlay,
  OwnStock: OwnStockPlay,
  PageBar: PageBarPlay,
  PeriodBar: PeriodBarPlay,
  PeriodGraph: PeriodGraphPlay,
  PickList: PickListPlay,
  Placeholder: PlaceholderPlay,
  PlanCard: PlanCardPlay,
  Popover: PopoverPlay,
  Preview: PreviewPlay,
  ProjectLine: ProjectLinePlay,
  QuickFilters: QuickFiltersPlay,
  ReadinessStrip: ReadinessStripPlay,
  Sheet: SheetPlay,
  Shortcuts: ShortcutsPlay,
  SidePanel: SidePanelPlay,
  SourceChip: SourceChipPlay,
  SourcePick: SourcePickPlay,
  SpecialDiagram: SpecialDiagramPlay,
  Spinner: SpinnerPlay,
  StateCell: StateCellPlay,
  StatsPanel: StatsPanelPlay,
  StatusSelect: StatusSelectPlay,
  StatusSign: StatusSignPlay,
  Stepper: StepperPlay,
  StockMeter: StockMeterPlay,
  StockRow: StockRowPlay,
  Swatch: SwatchPlay,
  SymbolPick: SymbolPickPlay,
  SyncBadge: SyncBadgePlay,
  SyncPanel: SyncPanelPlay,
  Select: SelectPlay,
  Tabs: TabsPlay,
  Tag: TagPlay,
  TextField: TextFieldPlay,
  ThemePick: ThemePickPlay,
  Tile: TilePlay,
  Toast: ToastPlay,
  ToolBar: ToolBarPlay,
  Tooltip: TooltipPlay,
  TopBar: TopBarPlay,
  TopCard: TopCardPlay,
  Tree: TreePlay,
  UsesList: UsesListPlay,
  Zoom: ZoomPlay,
};
