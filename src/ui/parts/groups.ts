/** The order and grouping of /dev/parts, and nothing else decides them (src/ui/parts.test.ts: each part once). */
export interface PartsGroup {
  title: string;
  parts: readonly string[];
}
export interface PartsLevel {
  title: string;
  /** What belongs there, in one line. */
  line: string;
  groups: readonly PartsGroup[];
}

const group = (title: string, parts: string): PartsGroup => ({ title, parts: parts.split(" ") });

export const LEVELS: readonly PartsLevel[] = [
  {
    title: "Building blocks",
    line: "src/ui/kit: know nothing of the app; texts and data come in as props.",
    groups: [
      group("Actions", "Button IconButton Chip Menu MoreMenu"),
      group("Input", "TextField Select Field Stepper Check Choice Choices Calendar PickList Tabs SourceChip"),
      group("Signs and values", "Icon Logo Bird Tag Swatch Preview Meter StockMeter MatchMeter Spinner"),
      group("Messages", "Notice Placeholder Toast Tooltip"),
      group("Containers", "Card Disclosure Popover Dialog Sheet Tree GroupNav"),
      group("Touch", "BottomNav TopBar"),
    ],
  },
  {
    title: "App parts",
    line: "Know the app (texts, the library, stores) and are used on several pages.",
    groups: [
      group("Page frame", "AppBrand AppMenu PageBar ListPage ListHead SidePanel HelpLink LinkRow Group Zoom"),
      group("Choosing and editing", "BrandField HuePicker InlineName InlineText QuickFilters SourcePick StatusSelect ThemePick"),
      group("Materials", "AmountRow BuyButtons ColourCell ColourTable GetRow MaterialPanel MaterialTile NoteSign OrderButton OwnStock StateCell StockRow UsesList ReadinessStrip"),
      group("Key and stitches", "KeyIcon KeyRow SpecialDiagram"),
      group("Projects and designs", "FocusRow ListRow LogToday ProjectLine StatusSign Tile TopCard"),
      group("Numbers", "Facts Figures Graph"),
      group("Sync and devices", "DeviceRow SyncBadge SyncPanel"),
    ],
  },
  {
    title: "One page's own",
    line: "Used by one page only, and kept in that feature's folder.",
    groups: [
      group("Account", "AccountPanel PlanCard"),
      group("Statistics", "DayRow MonthPictures PeriodBar PeriodGraph StatsPanel"),
      group("App check", "CheckList"),
      group("Editor", "KeyForm MirrorFrom NewPattern NowTool Shortcuts SymbolPick ToolBar"),
    ],
  },
];

/** Every part, in the page's order. */
export const ORDER: readonly string[] = LEVELS.flatMap((l) => l.groups.flatMap((g) => g.parts));
