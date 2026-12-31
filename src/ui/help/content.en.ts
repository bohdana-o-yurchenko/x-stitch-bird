import type { HelpTexts } from "./help";

/** The help pages in English (ids shared with content.uk.ts — see help.ts). */
export const HELP_EN: HelpTexts = {
  title: "Help",
  intro: "How to do things in пташечка: making a design, stitching one, and the app itself. Can’t find it? Search all questions.",
  search: "Search help",
  contents: "All help",
  onThisPage: "On this page",
  next: "Next",
  parts: { design: "Designing", stitch: "Stitching", everyone: "Account and devices" },
  pages: [
    {
      id: "start",
      title: "Start a design",
      intro: "A new design, its size and fabric, its brands — and whether you need an account.",
      groups: [
        {
          title: "Starting",
          qs: [
            {
              id: "new",
              q: "How do I start a new design?",
              a: [
                "**Design ▾ ▸ New ▸ Blank design…**",
                "Give it a name and the size in stitches (width × height). The finished size in cm is shown as you type.",
                "Pick a **preset** — **Simple** (cross & backstitch, DMC), **Everything**, **Like this design**, or one of yours — or set it up on the right. The **Materials**: the **Base** — fabric, plastic canvas or a wooden blank — with its count (the colour, or a real fabric from the catalogue, later in the side panel ▸ **Fabric**); how the floss comes (**One brand**, **Several brands**, **Numbered organizer**) and which brand; beads the same, or **No beads**. Then switch the other stitches on or off: backstitch, French knots, partial stitches, special stitches.",
                "Set up something you'll use again? **＋ Save as preset…** and give it a name; signed in, it's kept in your account. Point at one of yours: ✕ deletes it, a double-click renames it. A new design opens on the preset you used last.",
                "Everything can change later in the side panel ▸ **This design uses** — which can save it as a preset too.",
              ],
              shot: true,
            },
            {
              id: "paper-chart",
              q: "I’m copying a paper chart. Where do I begin?",
              a: [
                "**☰ ▸ Quick start guide** walks you through it in 10 short steps.",
                "In short: a new design of the chart’s size, the key, the chart’s scan behind the stitches, then trace — or let [Autofill](import#autofill) do it block by block.",
              ],
            },
            {
              id: "same-key",
              q: "Can I start a new design with the key of the one I have open?",
              a: [
                "In the New dialog, the preset **Like this design**.",
                "You get the same entries, symbols, brands and fabric, on an empty chart.",
              ],
            },
            {
              id: "from-photo",
              q: "How do I turn a photo or drawing into a design?",
              a: [
                "**Design ▾ ▸ New ▸ From a photo…**",
                "Choose the width in stitches and the most colours; the preview updates as you go.",
                "**Leave lightest colour unstitched** leaves the background as bare fabric.",
                "Tick **Keep the photo open as a reference window** to have it beside the chart.",
              ],
            },
            {
              id: "size",
              q: "How do I change the size later?",
              a: [
                "Side panel ▸ **Grid & size** ▸ **Grid size**:",
                "**Resize…** — a new width and height, the design centred or kept at the top-left.",
                "**Extend canvas…** — add cells on any side. **Crop to content** — cut the empty edges off.",
                "All of them can be undone, and a version is saved first.",
              ],
              shot: true,
            },
            {
              id: "numbering",
              q: "My paper chart numbers its rows and columns differently",
              a: [
                "Side panel ▸ **Grid & size** ▸ **Numbering**: the first column and row, labels every 5 or 10, or **Number from centre**.",
                "The rulers, the status bar, Go to cell, the checks and the printed PDF all follow it.",
              ],
            },
            {
              id: "brands",
              q: "Which thread and bead brands can this design use?",
              a: [
                "Side panel ▸ **This design uses** ▸ **Floss** and **Beads** (the same in the New dialog). Built in: DMC (stranded cotton, and its Étoile, Light Effects and Satin lines — pick one under DMC), Anchor, Madeira, Dimensions, Avrora, CXC; Mill Hill and Preciosa beads.",
                "**One brand** is the usual: pick its chip, and the key form has only the search, which names it. **Several brands**: tick a chip each; in the key form the brand is chosen beside the search. **＋ Your own** names a brand of your own.",
                "**No beads** leaves Bead and Floss + bead out of the key.",
              ],
              shot: true,
            },
            {
              id: "organizer",
              q: "My kit’s floss has only numbers — 1, 2, 3 — no brand",
              a: [
                "Side panel ▸ **This design uses** ▸ **Floss** (or **Beads**) ▸ **Numbered organizer**.",
                "Each colour is then a number and a colour, and stays in this design only.",
              ],
            },
            {
              id: "pattern-info",
              q: "Where do I write the designer, the source and the copyright?",
              a: [
                "Side panel ▸ **Design info**.",
                "The top fields go into the .oxs file (other apps show the name and author); the rest are kept in your .xbird file.",
                "**Instructions** are printed on their own pages of the PDF chart.",
              ],
              shot: true,
            },
          ],
        },
        {
          title: "Fabric",
          qs: [
            {
              id: "base",
              q: "Plastic canvas or a wooden blank?",
              a: [
                "Side panel ▸ **Fabric** ▸ **Generic** ▸ **Base**: **Fabric**, **Plastic** or **Wood**, and its count — also in the **New** dialog; presets keep it.",
                "**Thickness** (wood 3 mm, plastic 1.2 mm to start with): the floss goes through it at every hole, so the shopping list counts more.",
                "A blank is used as it is: **Grid & size** says how many holes it needs.",
              ],
            },
            {
              id: "real-fabric",
              q: "Designing for a real fabric",
              a: [
                "Side panel ▸ **Fabric** ▸ **From the catalogue**: pick one — Zweigart Lugana 25 ct · 101 — and **Use this fabric**. Its count and colour come with it, and the chart is drawn in its colour.",
                "Linen and evenweave: over one thread, or **over two** (25 ct over two is 12.5 stitches per inch).",
                "**Change…** picks another; **Generic** lets it go and keeps its count and colour.",
                "The PDF names it in its materials; .oxs files keep it. Not in the catalogue? [Add your own](floss#own-fabric).",
              ],
              shot: true,
            },
            {
              id: "margins",
              q: "How much fabric to cut?",
              a: [
                "Side panel ▸ **Grid & size**: the design’s size in cm, the **Margins** you leave on each side, and the piece to **Cut**.",
                "The shopping list and the PDF go by the same size.",
              ],
            },
          ],
        },
        {
          title: "With or without an account",
          qs: [
            {
              id: "account",
              q: "Do I need an account?",
              a: [
                "No. Without one you have the whole editor and one design, kept in this browser — download its work file (.xbird) now and then.",
                "Signed in: up to 20 designs on every device, your own threads and beads everywhere, versions kept in the account.",
                "**Sign in** is at the top right: Google, or a code sent by email.",
              ],
            },
            {
              id: "keep-pattern",
              q: "Why does a new design ask “Keep this design?”",
              a: [
                "Signed out there is one design, so a new one would take its place.",
                "**Download it, then continue** saves the .xbird first; **Sign in to keep it** keeps both; **Replace without saving** lets the old one go.",
              ],
            },
            {
              id: "install",
              q: "Can I install it like an app?",
              a: [
                "Yes — it opens without the internet then: [Install the app](offline#installed).",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "import",
      title: "Bring in a chart or a picture",
      intro: "Open other apps’ files, read a PDF chart, or put a scan behind the chart and trace it.",
      groups: [
        {
          title: "A file from another app",
          qs: [
            {
              id: "oxs",
              q: "I have an .oxs file (Хрестики, Ruta Stitch …) or a Pattern Maker .xsd",
              a: [
                "**Design ▾ ▸ New ▸ From an .oxs or .xsd file…**, or drop the file on the editor.",
                "It always comes in as a new design. Stitches the app can’t show are counted in the message that follows.",
              ],
              shot: true,
            },
            {
              id: "drop",
              q: "Can I just drag a file in?",
              a: [
                "Yes — drop a design, a picture or a PDF anywhere on the editor.",
                "A picture asks what it should be: a **Floating photo window**, the **Image behind the chart**, or **Turn into design**.",
              ],
            },
            {
              id: "pdf-chart",
              q: "I have a PDF chart made by a cross-stitch app",
              a: [
                "**Design ▾ ▸ New ▸ From a PDF chart…** reads the chart and the key, not just a picture of them.",
                "It works with PDFs from cross-stitch apps (Pattern Maker, FlossCross, Pattern Keeper-ready files, this app’s own). Not with scans or photos.",
                "If something doesn’t add up, it asks — see [the key step](import#pdf-key).",
                "The PDF is kept behind the chart, lined up, and in a floating window on its key page.",
              ],
            },
            {
              id: "pdf-key",
              q: "The PDF reader asks me to set up the key",
              a: [
                "Each symbol it couldn’t match is listed with its picture, its key line and its cells.",
                "The PDF is on the left, at that key line. **Choose…** a thread or bead, or leave the symbol out.",
                "**Next** works once every symbol is set or left out.",
              ],
            },
            {
              id: "pdf-scan",
              q: "“No design could be read” — my PDF is a scan",
              a: [
                "A scan or a PDF of photos has no chart inside to read. Trace it instead:",
                "make a [blank design](start#new), put the PDF [behind the chart](import#underlay), its key page in a [photo window](import#photo-window), then use [Autofill](import#autofill).",
              ],
            },
            {
              id: "own-pdf",
              q: "Can I get my design back from a PDF I exported here?",
              a: [
                "Yes: this app’s PDFs carry the design inside. **Design ▾ ▸ New ▸ From a PDF chart…** reads it back exactly.",
                "Photos aren’t in it — the .xbird work file has those.",
              ],
            },
            {
              id: "unknown-colours",
              q: "The file has colours no brand here has",
              a: [
                "You’re asked once: **My own threads** (each keeps its number and colour, in a brand of its own) or **Numbered organizer**.",
              ],
            },
            {
              id: "xbird-duplicate",
              q: "I opened a .xbird of a design I already have",
              a: [
                "Signed in, you’re asked: **Replace mine** (yours goes into Versions first) or **Add as a new design**.",
                "If the file is exactly what you have, it just opens.",
              ],
            },
          ],
        },
        {
          title: "Tracing a paper chart",
          qs: [
            {
              id: "underlay",
              q: "How do I put the scan behind the chart and trace over it?",
              a: [
                "Side panel ▸ **References** (the picture icon in the bar at the bottom) ▸ **Put behind the chart…** — a scan, photo or PDF.",
                "The straightening window opens: drag 4 corners onto the chart’s grid.",
                "Then draw over it; **Opacity** and **Show** are in the same section.",
              ],
              shot: true,
            },
            {
              id: "scan-vs-photo",
              q: "Scan or photo — which is better?",
              a: [
                "A scan or PDF: flat and sharp, it lines up exactly and Autofill reads it far better.",
                "A photo works too — straighten it by its corners, then fine-tune block by block.",
              ],
            },
            {
              id: "straighten",
              q: "My photo is crooked or taken at an angle",
              a: [
                "References ▸ **Straighten (4 corners)…**: drag each round handle onto a corner of the grid; a magnifier shows while you drag.",
                "Arrow keys move the last corner by one pixel (`Shift` — ten).",
                "Say how many columns and rows the corners take in — the predicted grid is drawn over the photo before you apply.",
              ],
              shot: true,
            },
            {
              id: "line-up",
              q: "How do I line it up exactly, block by block?",
              a: [
                "Press `U` (or the edit button by the zoom) to edit the image; drag it, or drag its handles.",
                "Zoomed in, a frame appears in the middle: drag its side onto a grid line and the photo follows.",
                "Arrow keys nudge by 0.1 cell, `Shift`+arrows by 1. `U` or `Esc` again to stitch.",
              ],
              shot: true,
            },
            {
              id: "rotate",
              q: "The scan is slightly tilted",
              a: [
                "While editing the image, **↺ ↻** above it (or `[` and `]`) turn it 0.2° a step.",
                "The exact angle is in References ▸ **Adjust**.",
              ],
            },
            {
              id: "image-undo",
              q: "I moved the image by mistake",
              a: ["While editing the image, `Ctrl/⌘+Z` undoes the image’s own changes. Your stitches aren’t touched."],
            },
            {
              id: "edit-vs-behind",
              q: "The image covers my stitches and I can’t draw",
              a: [
                "It’s in editing mode: the toolbar is greyed out. Press `U` or `Esc`, or the edit button by the zoom.",
              ],
            },
            {
              id: "pdf-pages",
              q: "My chart is a PDF of several pages",
              a: [
                "You pick the page to start with. Change it any time: **‹ Page 3 of 12 ›** in References (or in the window’s bar).",
                "Each page keeps its own place and straightening.",
              ],
            },
            {
              id: "autofill",
              q: "Can the app fill in the symbols for me?",
              a: [
                "Yes, one 10 × 10 block at a time: **Autofill** in the toolbar, or `Shift+F`.",
                "First: the key, the image behind the chart, and a few cells of each symbol stitched by hand.",
                "Line the block up, click it, look at the faint suggestions: **Accept** (`Enter`) or **Decline** (`Esc`).",
                "**Symbols only** and the held eye help to compare with the scan.",
              ],
              shot: true,
            },
            {
              id: "autofill-tips",
              q: "Autofill gets it wrong or finds nothing",
              a: [
                "Line the block up more closely (`U`), then try again.",
                "Stitch a few more cells by hand — it learns from what you mark.",
                "Make each key symbol look like the paper’s; [draw your own](key#symbols) where none matches.",
              ],
            },
          ],
        },
        {
          title: "A photo beside the chart",
          qs: [
            {
              id: "photo-window",
              q: "How do I keep the paper key in view while I work?",
              a: [
                "Side panel ▸ **References** ▸ **Open in a window…** — a photo, scan or PDF in a window you can move and resize.",
                "The slider in its bar makes it see-through; **—** folds it away.",
              ],
              shot: true,
            },
            {
              id: "marker",
              q: "Can I tick off what I’ve already copied?",
              a: ["The marker button in the window’s bar: paint over key lines or parts of the chart. Colour, size and undo are beside it."],
            },
            {
              id: "shade-stitched",
              q: "Can the photo show what I’ve already stitched?",
              a: [
                "When the window shows the whole chart, the shading button in its bar shades every cell already on the chart.",
                "The grid button draws the design’s grid over the photo and follows the cell you point at on the chart.",
              ],
            },
            {
              id: "window-controls",
              q: "How do I zoom, rename or remove a window?",
              a: [
                "Zoom with the wheel or a pinch; move the photo with the hand or a right-drag.",
                "Double-click the title to rename it.",
                "✕ deletes the picture from the design (it asks first). To just hide it: References ▸ **Hide**.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "key",
      title: "Compose the key",
      intro: "Every thread, blend, bead and stitch you draw with is an entry in the key.",
      groups: [
        {
          title: "Adding entries",
          qs: [
            {
              id: "add",
              q: "How do I add a thread?",
              a: [
                "**+ Add** — the form opens in the side panel.",
                "Type the number and press `Enter`, or pick it in the list. Choose strands and the symbol, then **Add**.",
              ],
              shot: true,
            },
            {
              id: "types",
              q: "What kinds of entries are there?",
              a: [
                "**Cross** (full or half ╱ ╲) · **Back** (backstitch) · **Knot** (French knot) · **Floss+bead** · **Bead** · **Special** ([special stitches](key#specials)).",
                "Only the kinds the design uses are there — backstitch, knots, beads and special stitches are switched on in the side panel ▸ **This design uses**. With cross stitch alone there's no choice to make, so no row of kinds at all.",
                "Quarter, three-quarter and petite stitches use a cross entry — see [partial stitches](draw#partial).",
              ],
              shot: true,
            },
            {
              id: "specials",
              q: "Smyrna crosses and other special stitches",
              a: [
                "A **Special** entry: a fixed block of stitches placed with one click — Smyrna crosses, Rhodes, Algerian eye… Floss, strands, line style and colour as for backstitch.",
                "Switch them on in the **New** dialog or the side panel ▸ **This design uses**. Then **Special**, the last of the key form's kinds, shows every one there is: pick a tile. The form comes back with it as a card with **Another** beside it; the other kinds stay above (greyed once it's on the chart). A stitch on the chart can only become one of the same size.",
                "**＋ Draw your own** (the last tile): click where the needle comes up, then where it goes down; each stitch starts afresh; the numbers are the sewing order. Yours are kept in your account (signed out, in this browser) for every design; all of them on the **Stitches** page.",
                "**↺ ↻** in the toolbar (or **R**) turn the next one a quarter. Its size never changes.",
                "The PDF to print gets a **How to stitch** page: each one numbered, in steps — what's sewn already in dark, each step's stitches in colour.",
              ],
              shot: true,
            },
            {
              id: "blend",
              q: "How do I make a blend?",
              a: [
                "Add a second (and third) line to the entry: each line is a floss with its own strands.",
              ],
            },
            {
              id: "bead-between",
              q: "A bead sits on a grid line, not in a cell",
              a: [
                "A **Bead** entry ▸ **Placement** ▸ **Between cells**; for floss + bead, the stitch **Between cells**.",
                "It goes on the corners and middles of cells, like a French knot.",
              ],
            },
            {
              id: "knot",
              q: "French knots, and how many wraps",
              a: ["A **Knot** entry, with its strands and wraps (1–3). Knots go on the corners, edges and middles of cells."],
            },
            {
              id: "line-style",
              q: "Backstitch style and colour on the printed chart",
              a: [
                "A backstitch entry has a line style (dashes, dots …) and a line colour for the printed chart.",
                "On screen in **Colour** view the line is the thread’s colour; its width grows with strands.",
              ],
            },
            {
              id: "symbols",
              q: "Choosing symbols that match my paper chart",
              a: [
                "The symbol row shows the current one and the next free ones; **All…** has every symbol in tabs.",
                "Nothing alike? **Draw your own symbol…** — circles, squares, stars, lines, arrows; filled, outlined or cut out.",
                "Picking a symbol another entry uses swaps the two.",
              ],
            },
            {
              id: "own-thread",
              q: "My thread isn’t in the list",
              a: [
                "**+** on the search row adds a thread of your own: brand, number, name, colour.",
                "⧉ on any colour (pointing at it) makes a copy of it to change.",
                "Signed in, your own threads are kept in your account for every design.",
              ],
            },
            {
              id: "duplicate-entry",
              q: "“Same colour already in your key” — can I add it anyway?",
              a: ["Yes: the button turns into **Add anyway**. Useful for the same floss with a different symbol."],
            },
          ],
        },
        {
          title: "Working with the key",
          qs: [
            {
              id: "key-search",
              q: "I have 40 entries. How do I find one?",
              a: [
                "From 10 entries the key gets a search box, an order (as added · by number · most used) and **Group by type**.",
                "Only the view changes — the chart and the `1`–`9` keys stay as they were.",
              ],
              shot: true,
            },
            {
              id: "key-numbers",
              q: "Switching entries fast",
              a: [
                "`1`–`9` pick the first nine entries (their numbers are on the rows).",
                "Or hold `Alt/⌥` and click a stitch on the chart — see [the picker](draw#picker).",
              ],
            },
            {
              id: "edit-entry",
              q: "Changing an entry after I’ve drawn with it",
              a: [
                "Double-click the row (or ✎). Change the colour, strands, symbol — the chart follows.",
                "Once on the chart, an entry can change its kind within the same placing: **in a cell** — cross, floss + bead, bead; **between cells** — French knot, bead, floss + bead. A special stitch can become another of the same size.",
                "A cross also used for ¾, ¼ or petites stays a cross. What can’t share a cell after the change goes — Undo brings it back. **Replace in selection** follows the same rules.",
              ],
            },
            {
              id: "duplicate-key",
              q: "Copying an entry",
              a: ["⧉ on the row opens the form with a copy — change what differs and add it."],
            },
            {
              id: "delete-entry",
              q: "Deleting an entry",
              a: ["✕ on the row. It asks first and says how many stitches go with it. Undo brings everything back."],
            },
          ],
        },
      ],
    },
    {
      id: "draw",
      title: "Draw",
      intro: "Tools, kinds of stitches, and the ways to draw faster.",
      groups: [
        {
          title: "Basics",
          qs: [
            {
              id: "pencil",
              q: "How do I draw?",
              a: [
                "Pick an entry in the key, then **Draw** (`P`) and click or drag on the chart.",
                "Brush size 1–5: the numbers next to it, or `Shift+1` … `Shift+5`.",
              ],
              shot: true,
            },
            {
              id: "shapes",
              q: "Lines, rectangles and filling an area",
              a: [
                "Line `L` · rectangle outline `R` · filled rectangle `Shift+R` · fill `F`.",
                "Fill takes the area of one colour (or of empty cells) you click in.",
              ],
            },
            {
              id: "override",
              q: "Why won’t it draw over stitches that are already there?",
              a: [
                "By default drawing fills only empty cells, so you can’t spoil what’s done.",
                "**Override** (`O`) lets it replace what’s there. Press `O` again to go back.",
              ],
              shot: true,
            },
            {
              id: "picker",
              q: "Taking a colour from the chart",
              a: [
                "Hold `Alt/⌥` and click a stitch: its entry becomes the one you draw with.",
                "Or the picker tool, `I`.",
              ],
            },
            {
              id: "navigate",
              q: "Moving around and zooming",
              a: [
                "Hold `Space` and drag, whatever the tool. On a trackpad: two fingers move, a pinch zooms.",
                "`+` and `−` zoom, `0` fits the whole chart. A mouse wheel zooms.",
              ],
            },
            {
              id: "views",
              q: "Colour, Both, Symbols",
              a: [
                "The switch above the zoom. **Colour** to check colours, **Symbols** to compare with a paper chart, **Both** for everything.",
              ],
            },
            {
              id: "panel",
              q: "More room for the chart",
              a: [
                "`K` hides and shows the side panel (also the button at the top right).",
                "Drag the panel’s left edge to make it wider or narrower; double-click it for the usual width.",
              ],
            },
          ],
        },
        {
          title: "Kinds of stitches",
          qs: [
            {
              id: "half",
              q: "Half crosses",
              a: ["A cross entry with **Stitch** ╱ or ╲. Each direction is its own entry with its own symbol."],
            },
            {
              id: "partial",
              q: "Quarter, three-quarter and petite stitches",
              a: [
                "The **Partial** tool; the kind is beside it, or press `Q` to switch.",
                "The corner nearest the pointer gets it; several can share a cell.",
                "They use your cross entries — no separate entries needed.",
                "No Partial tool? Switch **Partial stitches** on in the side panel ▸ **This design uses**.",
              ],
              shot: true,
            },
            {
              id: "backstitch",
              q: "Backstitch",
              a: [
                "Pick a backstitch entry and **Draw**: click, click, click — each click adds a line from the last point.",
                "Points snap to cell corners and the middles of cells.",
                "`Esc`, a double-click or a right-click ends the line.",
              ],
            },
            {
              id: "points",
              q: "French knots and beads between cells",
              a: ["Pick the entry and click where it goes — corners, edges and middles of cells. Dragging places one at each point."],
            },
            {
              id: "beads",
              q: "Beads in a cell",
              a: ["A bead takes its whole cell: it doesn’t go on top of a stitch unless [Override](draw#override) is on."],
            },
          ],
        },
        {
          title: "Faster",
          qs: [
            {
              id: "mirror",
              q: "A symmetric design — draw one side, get the others",
              a: ["**Mirror** (`M`) switches: off → left–right → top–bottom → all four. A dashed line shows the axis."],
            },
            {
              id: "mirror-from-centre",
              q: "I drew one half — copy it to the other side",
              a: ["**Transform ▾ ▸ Mirror from centre…** — left to right, top to bottom, or one quarter to all four."],
            },
            {
              id: "copy-paste",
              q: "Copy, paste and move a part",
              a: [
                "**Select** (`S`) and drag a box; `Shift` adds to it.",
                "Drag inside to move it; arrow keys nudge (`Shift` — 10 cells).",
                "`Ctrl/⌘+C`, `X`, `V`. A pasted piece follows the pointer: click or `Enter` places it, `Esc` cancels.",
              ],
            },
            {
              id: "select-colour",
              q: "Selecting everything of one colour",
              a: [
                "**Magic wand** (`W`): click — the connected cells of that entry.",
                "`Shift`+click — every cell of it on the chart.",
              ],
            },
            {
              id: "transform-selection",
              q: "Turning or flipping just a part",
              a: ["Select it; the bar above the chart has flip ↔, flip ↕ and rotate 90°."],
            },
            {
              id: "replace-in-selection",
              q: "Replacing one colour with another — only in an area",
              a: [
                "Select the area (`S`, or the magic wand), then **Replace key…** on the bar above the chart.",
                "Left: the entries in the selection; right: what one becomes. Only the selected cells change.",
                "To change a colour everywhere, [edit the entry](key#edit-entry) instead.",
              ],
              shot: true,
            },
            {
              id: "paste-other-pattern",
              q: "Copying from one design into another",
              a: [
                "Copy, then — without leaving the editor — **Design ▾ ▸ New** or **Open .xbird work file…**, and paste. Key entries it doesn’t have are added.",
                "Going to My designs empties the clipboard.",
              ],
            },
            {
              id: "toolbar",
              q: "Too many buttons",
              a: [
                "**☰ ▸ Toolbar** hides the line, rectangle and fill tools.",
                "Partial stitches are only there when the design uses them — side panel ▸ **This design uses**.",
                "Their keys still work.",
              ],
            },
          ],
        },
        {
          title: "Around the chart",
          qs: [
            {
              id: "shortcuts",
              q: "Every keyboard shortcut",
              a: [
                "The keyboard button ⌨ at the top right lists them all.",
                "On a Mac `⌘` and `⌥`; elsewhere `Ctrl` and `Alt` — the help writes `Ctrl/⌘`.",
              ],
              shot: true,
            },
            {
              id: "layouts",
              q: "Shortcuts with a Ukrainian keyboard",
              a: ["They work without switching to English: the key is read by where it is, so `P` is also З."],
            },
            {
              id: "side-panel",
              q: "The side panel’s sections",
              a: [
                "The icons along its bottom: References, Chart checks, Totals | Fabric, Grid & size, This design uses, Design info, Versions.",
                "One opens at a time under the key; drag the line above it to give it more room, double-click for the usual height.",
              ],
              shot: true,
            },
            {
              id: "tips",
              q: "Tip of the day",
              a: [
                "Once a day the editor shows a small tip in its corner: a shortcut for something you do, or a feature you haven’t found yet. It picks ones that are new to you.",
                "**Show me** points at the place; **Read more** opens its help; ‹ › show the others.",
                "**☰ ▸ Tip of the day** brings it any time; untick **Show a tip each day** to stop it coming by itself.",
              ],
            },
            {
              id: "guide",
              q: "The quick start guide again, and what’s new",
              a: ["**☰ ▸ Quick start guide** and **☰ ▸ What’s new** in the editor; **☰ ▸ Projects guide** on the other pages."],
            },
          ],
        },
      ],
    },
    {
      id: "check",
      title: "Check",
      intro: "Find mistakes before you stitch or share.",
      groups: [
        {
          title: "Looking for mistakes",
          qs: [
            {
              id: "chart-checks",
              q: "Can the app look for mistakes?",
              a: [
                "Side panel ▸ **Chart checks**: tick what to look for — **Empty cells**, **Lone stitches**, **Near symmetry** — and **Run checks**.",
                "‹ › step through what’s found; the chart jumps to each. ✕ hides one for now.",
                "Nothing on the chart is changed.",
              ],
              shot: true,
            },
            {
              id: "highlight",
              q: "Showing only one colour",
              a: ["`V`, or the eye in the key’s header: the chosen entry stays, everything else fades."],
            },
            {
              id: "hide-kinds",
              q: "Hiding beads, backstitch or knots to see what’s under them",
              a: [
                "The layers button by the zoom: untick a kind. **Show all** brings everything back.",
                "Hidden kinds are left alone by the eraser and the picker.",
              ],
              shot: true,
            },
            {
              id: "compare",
              q: "Comparing with the paper",
              a: [
                "Switch to **Symbols**, and set the image behind the chart’s **Opacity** in References.",
                "Or a [photo window](import#photo-window) with its grid on — it follows the cell you point at.",
              ],
            },
            {
              id: "go-to-cell",
              q: "Jumping to column 47, row 112",
              a: ["`Ctrl/⌘+G`, then type the column and row as the paper numbers them."],
            },
            {
              id: "ambiguous",
              q: "Marking a cell I’m unsure about",
              a: [
                "Point at the cell and press `A` — a small corner mark. `A` again takes it off.",
                "`Shift+A` (or **⚑ N ambiguous** in the status bar) jumps to the next one.",
                "Marks never print or export; **▾** next to the count clears them all.",
              ],
              shot: true,
            },
            {
              id: "status-bar",
              q: "What exactly is in this cell?",
              a: ["Point at it: the status bar at the bottom shows its column and row and everything in it."],
            },
            {
              id: "totals",
              q: "How many stitches, and how much floss to buy?",
              a: [
                "Side panel ▸ **Totals & shopping list**: counts by kind of stitch, then each thread with its stitches, metres and skeins, and each bead with its packs.",
                "Every stitch is measured as worked on its own, through the base at every hole — a wooden blank takes far more floss than Aida. Each length you cut loses its start and end (**Tails**, under **More**), and a lone stitch costs at least 8 cm a strand. **Ease** adds your own spare.",
                "**Fabric** and **Grid & size**: the base's thickness, the margins you leave on each side and the fabric to cut — or, on a blank, how many holes it needs.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "fix",
      title: "Fix problems",
      intro: "Undo, go back in time, and what to do when something doesn’t work.",
      groups: [
        {
          title: "Going back",
          qs: [
            {
              id: "undo",
              q: "Undo and redo",
              a: [
                "`Ctrl/⌘+Z` undoes; `Ctrl/⌘+Shift+Z` (or `Ctrl+Y`) redoes — up to 60 steps.",
                "Opening another design starts the history afresh — [Versions](fix#versions) go further back.",
              ],
            },
            {
              id: "versions",
              q: "Going back to how it was an hour ago",
              a: [
                "Side panel ▸ **Versions** (the clock icon): copies saved every few minutes and before every big change.",
                "**Restore** — the current state is saved as a version first, so nothing is lost.",
              ],
              shot: true,
            },
          ],
        },
        {
          title: "Fixing the chart",
          qs: [
            {
              id: "wrong-colour",
              q: "I used the wrong colour",
              a: [
                "Everywhere: [edit the entry](key#edit-entry) — the chart follows.",
                "In one area: [Replace key…](draw#replace-in-selection).",
                "One patch: the [magic wand](draw#select-colour), then draw or replace.",
              ],
            },
            {
              id: "eraser-modes",
              q: "Erasing only the backstitch, or only one knot",
              a: [
                "Point the eraser at a line: it’s highlighted, and only lines are erased.",
                "The same for a knot or a bead between cells. Anywhere else the eraser clears whole cells.",
              ],
            },
            {
              id: "clear-area",
              q: "Clearing a whole area",
              a: ["Select it and press `Delete` (or **Clear cells** on the bar)."],
            },
            {
              id: "shift-all",
              q: "Everything is one cell off",
              a: ["`Ctrl/⌘+A` selects all; arrow keys move it, then click outside or `Esc`."],
            },
            {
              id: "re-align",
              q: "The image behind slid out of line after a few blocks",
              a: ["Line it up again on the block you’re on: `U`, drag the frame’s side onto a grid line — see [lining up](import#line-up)."],
            },
            {
              id: "resize",
              q: "Too big, too small, or I need a margin",
              a: [
                "**Grid & size** ▸ **Resize…**, **Extend canvas…**, **Crop to content** — or select and **Crop to selection**.",
              ],
            },
            {
              id: "mirrored-halves",
              q: "“New key entries for mirrored half crosses” — what happened?",
              a: [
                "Flipping or turning the chart turns ╱ into ╲. Each direction is its own entry, so the missing ones were made, with new symbols.",
              ],
            },
          ],
        },
        {
          title: "Something doesn’t work",
          qs: [
            {
              id: "cant-draw",
              q: "It won’t draw!",
              a: [
                "No entry is chosen — pick one in the key.",
                "The cell already has a stitch — turn on [Override](draw#override) (`O`).",
                "The image behind the chart is being edited (toolbar greyed out) — press `U`.",
                "Autofill, the picker or the eraser is the tool — press `P`. Or that kind is [hidden](check#hide-kinds).",
              ],
            },
            {
              id: "edit-here",
              q: "“Being edited in another window”",
              a: [
                "The design is open somewhere else too; that window edits, this one follows.",
                "**Edit here** takes over — the other window saves its last changes first.",
              ],
            },
            {
              id: "two-places",
              q: "“Changed in two places”",
              a: [
                "It was changed here and elsewhere (offline, for example). Both are shown — pick one.",
                "The other is kept in [Versions](fix#versions), so nothing is lost.",
              ],
            },
            {
              id: "support",
              q: "Something else is wrong",
              a: ["**☰ ▸ Something went wrong?** — write to us. A screenshot and the work file help most."],
            },
          ],
        },
      ],
    },
    {
      id: "export",
      title: "Export, print, share",
      intro: "A PDF to stitch from, files for other apps, pictures and a shopping list.",
      groups: [
        {
          title: "Printing",
          qs: [
            {
              id: "print",
              q: "Printing the chart",
              a: [
                "**Design ▾ ▸ PDF chart to print** — settings on the left, the real pages on the right.",
                "Paper (A4 or Letter, portrait or landscape), cell size, rows shared between pages.",
                "**Download PDF**.",
              ],
              shot: true,
            },
            {
              id: "print-presets",
              q: "Big cells, black and white, just for me",
              a: ["The buttons on top: **Full design** · **For me** · **Black & white** · **Large print**. Change anything after."],
            },
            {
              id: "print-charts",
              q: "Several charts in one PDF, a key on every page",
              a: [
                "**+ Add chart**: each chart has its own look for crosses and backstitch.",
                "**Key on every page** puts the entries a page uses under it.",
              ],
            },
            {
              id: "print-instructions",
              q: "Instructions in the PDF",
              a: [
                "Write them in **Design info** ▸ **Instructions**.",
                "A line starting with `- ` is a bullet, `# ` a heading; an empty line starts a new paragraph.",
              ],
            },
          ],
        },
        {
          title: "Other apps",
          qs: [
            {
              id: "pattern-keeper",
              q: "A PDF for Pattern Keeper",
              a: [
                "**Design ▾ ▸ PDF for Pattern Keeper**. It holds full crosses only — that’s what Pattern Keeper tracks.",
                "You’re told what’s left out. For everything, print the PDF chart.",
              ],
            },
            {
              id: "oxs-export",
              q: "Opening my design in Хрестики, Ruta Stitch or another app",
              a: ["**Design ▾ ▸ Open Cross Stitch file (.oxs)**."],
            },
            {
              id: "reader-check",
              q: "Does my app read the file properly?",
              a: [
                "**App check** (in the account menu, or in ☰ when signed out) — test files with every kind of stitch, numbered.",
                "Open one in your app and mark each **All good** or **Issues**.",
              ],
            },
          ],
        },
        {
          title: "Files and pictures",
          qs: [
            {
              id: "png",
              q: "A picture to show off",
              a: [
                "**Design ▾ ▸ Preview images ▸ stitched** looks like real embroidery.",
                "**Chart images** are the chart with its key, as PNG.",
              ],
              shot: true,
            },
            {
              id: "shopping-list",
              q: "A shopping list",
              a: ["**Design ▾ ▸ Shopping list (CSV)** — each thread with its skeins, metres and stitches, each bead with its packs; opens in Excel or Google Sheets. The same list is in the side panel ▸ **Totals** and on the PDF's **Materials** page."],
            },
            {
              id: "xbird",
              q: "Keeping everything — photos and versions included",
              a: [
                "**Design ▾ ▸ Download work file (.xbird)…** — the whole design with its pictures and versions.",
                "Open it again with **Open .xbird work file…**, on any computer.",
              ],
            },
            {
              id: "share",
              q: "Sending a design to someone",
              a: [
                "To print or stitch from: the PDF chart (it also carries the design, readable here).",
                "To edit in this app: the .xbird. In another app: the .oxs.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "patterns",
      title: "Your designs",
      intro: "Saving, finding your designs, stitching one yourself, and your account.",
      groups: [
        {
          title: "Saving",
          qs: [
            {
              id: "saving",
              q: "Is my work saved? Where?",
              a: [
                "Yes, by itself, a few seconds after you stop. The status bar says where: this browser or your account.",
                "`Ctrl/⌘+S` saves right now.",
              ],
            },
            {
              id: "signed-out",
              q: "Without an account — what happens to my work?",
              a: [
                "One design is kept in this browser. Browsers can wipe what they keep, so download the [work file](export#xbird) now and then.",
              ],
            },
            {
              id: "time-spent",
              q: "How long have I spent on this design?",
              a: ["Counted by itself while you work. Shown in **Versions**, **Design info** and **Totals**."],
            },
          ],
        },
        {
          title: "With an account",
          qs: [
            {
              id: "my-patterns",
              q: "Where are all my designs?",
              a: [
                "Click the logo, or **My designs** in the account menu (top right). On top, the three last worked on; under them, all of them.",
                "Gallery or list; the list shows size, stitches, time and space for each. Search by name or designer; the designers are at the left: press one to see only theirs.",
              ],
            },
            {
              id: "pattern-actions",
              q: "Rename, duplicate, download or delete a design",
              a: ["**⋯** on its card: Open · Download .xbird · Rename… · Duplicate · References… · Delete…"],
            },
            {
              id: "start-project",
              q: "Stitching one of my designs myself",
              a: [
                "**⋯ ▸ Start a project…** on its card, or **Design ▾ ▸ Start a project…** in the editor.",
                "Its colours, amounts and crosses are worked out; then it’s one of [your projects](projects#new-project). Needs the stitcher role too ([Designer or stitcher](app#modes)).",
              ],
            },
            {
              id: "limits",
              q: "My account is full",
              a: [
                "Free holds 20 designs and 150 MB of pictures (references, images behind the chart, projects’ photos and files together). Nothing is lost past it — the work stays in this browser.",
                "To make room: **⋯ ▸ References…** removes a design’s photos, or delete a design (download it first). Account ▸ **Plan** shows what Pro will give.",
              ],
            },
            {
              id: "devices",
              q: "The same design on my laptop and tablet",
              a: [
                "Signed in, it’s on every device. Open in two windows at once, one edits and the other follows.",
              ],
            },
            {
              id: "move-to-account",
              q: "Designs that are only in this browser",
              a: ["My designs marks them; **Move to my account** (or **⋯ ▸ Keep in my account**) puts them in."],
            },
            {
              id: "delete-account",
              q: "Deleting my account",
              a: ["Account menu ▸ **Account** ▸ **Delete account…** Download what you want to keep first."],
            },
          ],
        },
      ],
    },
    {
      id: "floss",
      title: "Floss, beads and fabrics",
      intro: "Every colour of every brand, real fabrics, equivalents, and your own threads, beads and fabrics.",
      groups: [
        {
          title: "The catalogue",
          qs: [
            {
              id: "catalogue",
              q: "Looking up any colour of any brand",
              a: [
                "The **Floss**, **Beads** and **Fabrics** tabs at the top. Brands and their series on the left — DMC’s Étoile, Light Effects and Satin are under DMC.",
                "While designing, **Only mine** and **In my designs** narrow the list.",
              ],
            },
            {
              id: "find-colour",
              q: "Finding a colour by number, name, code or family",
              a: [
                "The search takes a number, a name, `dmc 310` or a colour code like `#7A9CC6`.",
                "The dots pick a colour family; sort by colour or light to dark. A click on a code copies it.",
              ],
            },
            {
              id: "equivalents",
              q: "The same colour in another brand",
              a: [
                "Click a colour: its panel ▸ **Equivalents and similar colours** — from the maker’s chart where there is one, else the nearest by colour.",
              ],
            },
            {
              id: "shades",
              q: "A shade lighter or darker, or something similar",
              a: ["The colour’s panel ▸ **Equivalents and similar colours**: lighter and darker, and similar ones in a brand."],
            },
            {
              id: "used-in",
              q: "Which of my designs use this colour?",
              a: ["The colour’s panel ▸ **In my designs**. **In my designs** on the left shows only colours you’ve used. (While stitching it says which projects.)"],
            },
          ],
        },
        {
          title: "Fabrics",
          qs: [
            {
              id: "fabric-catalogue",
              q: "Real fabrics: Zweigart, DMC",
              a: [
                "**Fabrics**: each maker’s fabrics (Lugana, Stern-Aida, Belfast…) with every colour they come in; the tree on the left goes by maker, fabric and count.",
                "A fabric’s panel: its type and count (and per cm), the maker’s article number to order by, the same colour in its other fabrics.",
                "**Looks like**: each fabric is drawn as a DMC floss, or a blend of two or three — the colour the chart shows it in. Not yet compared with every real fabric, so take it as close.",
              ],
              shot: true,
            },
            {
              id: "own-fabric",
              q: "My fabric isn’t in the catalogue",
              a: [
                "**+ Fabric**, or **⋯ ▸ Duplicate…** in the panel of one that’s close: maker, fabric, type, count, colour number and name.",
                "**Looks like**: **Like DMC** (a number; **+ blend** for up to three) or **Own colour** when no DMC fits.",
                "It’s in your account, ready for [a design’s fabric](start#real-fabric) and your stash.",
              ],
            },
          ],
        },
        {
          title: "Your own",
          qs: [
            {
              id: "own-colours",
              q: "Adding my own thread, bead or brand",
              a: [
                "**+ Floss** / **+ Bead** on those pages, or **+** in the key form.",
                "A brand of your own (Kreinik, Toho, Weeks Dye Works …) is made by giving its name.",
              ],
            },
            {
              id: "series",
              q: "A series of my own",
              a: [
                "In the floss or bead form, **Series** under the brand: one of the brand’s, or type a new one.",
                "**+** while a series is open on the left starts in it; **⋯ ▸ Duplicate** in a colour’s panel keeps its series.",
              ],
            },
            {
              id: "missing-brands",
              q: "My brand isn’t built in",
              a: ["Add the colours you use as your own — they keep their brand’s name and go into .oxs files with it."],
            },
          ],
        },
      ],
    },
    {
      id: "projects",
      title: "Your projects",
      intro: "A project is a design you stitch: where its materials come from, what’s next in the queue, how far you’ve got.",
      groups: [
        {
          title: "Starting",
          qs: [
            {
              id: "what-project",
              q: "What is a project?",
              a: [
                "A design you stitch: its materials — from the kit or your stash — what’s still to buy, and your progress day by day.",
                "Projects, your stash and stats are the stitcher’s side of пташечка ([Designer or stitcher](app#modes)).",
              ],
            },
            {
              id: "new-project",
              q: "Starting a new project",
              a: [
                "**Projects ▸ + Project**, then where it comes from:",
                "**From my designs** — a design you made here; **From a design file** — .xbird, .oxs or .xsd, kept with the project as it came. Its colours, amounts and crosses are counted.",
                "**Not in пташечка** — a kit or a paper chart: its photo (or paste one, `Ctrl/⌘+V`), and the fabric, floss and beads typed in.",
                "Then its name, manufacturer, status, and for **Fabric**, **Floss** and **Beads** each: **From the kit** or **From the stash**. Everything can be changed later on its page.",
              ],
              shot: true,
            },
            {
              id: "other-app-progress",
              q: "I’ve been stitching it in Хрестики or Pattern Keeper",
              a: [
                "In the New project dialog: **Progress from Хрестики or Pattern Keeper…** — a .opgz or .pk_progress file. Every day you stitched becomes a day in the diary.",
                "Later: **⋯ ▸ Progress from a file…** on the project replaces its whole progress with the file’s (with Undo).",
              ],
            },
            {
              id: "finished-before",
              q: "Adding a project I finished long ago",
              a: [
                "**+ Project** with the status **Finished**: its dates, crosses and photo.",
                "It counts in that year’s [stats](stats#stats-what).",
              ],
            },
          ],
        },
        {
          title: "Statuses and the queue",
          qs: [
            {
              id: "statuses",
              q: "What do the statuses mean?",
              a: [
                "**Want to stitch** — an idea for later: nothing is set aside, it only shows what would be missing.",
                "**Kitting** — gathering materials: the stash is set aside, what’s missing goes on the shopping list. **Kitted** — all gathered (**Mark as kitted** when nothing’s missing).",
                "**Planned** — next to start. **Stitching** — first to get materials; progress is logged by day. **Paused** — its materials stay with it.",
                "**Finished** — what was set aside leaves the stash ([Finishing](project#finish)).",
                "The status button under a project’s name changes it; what each means is said under it.",
              ],
            },
            {
              id: "queue",
              q: "Who gets my stash first?",
              a: [
                "The queue: projects being stitched first, then paused, planned, kitted and kitting — and within each, as you arrange them. **№ 2 in the queue** says where one is.",
                "Drag a project (or ⋯ ▸ **Higher in the queue**) to move it; drop it on a status at the left, or into another group, to change its status, with Undo. This works while the projects are grouped by status.",
                "What you order from one project’s list is pinned to it: nobody earlier in the queue takes it. **Unpin — let the queue decide** gives it back.",
                "What you’ve ordered counts as coming: it’s on its way.",
              ],
              shot: true,
            },
            {
              id: "in-focus",
              q: "Projects in focus",
              a: [
                "★ **Put in focus** on a project being stitched: up to three stand at the right of the list with their progress, the days left and **Add crosses**.",
                "None starred: the ones you stitched last.",
              ],
            },
            {
              id: "find-project",
              q: "Finding a project",
              a: [
                "Search by name, manufacturer or design.",
                "**Group by**: **By status** (the queue), **By manufacturer**, or **By readiness** — **Everything here**, **Missing something** (fewest missing first), **Materials not known yet**.",
              ],
            },
          ],
        },
        {
          title: "Changing a project",
          qs: [
            {
              id: "project-menu",
              q: "Rename, a new photo, another design, delete",
              a: [
                "The name and manufacturer are changed where they are, on the project’s page.",
                "**⋯** (its card, row or page): **Progress from a file…**, **Change the photo…**, **Link a design…**, **Delete**.",
                "Deleting a project leaves its design and your stash as they are.",
              ],
            },
            {
              id: "stitcher-only",
              q: "Why can’t I open the design to edit it?",
              a: [
                "With only the stitcher role, designs aren’t edited here — the project’s colours and crosses are already counted from it.",
                "Its file can still be downloaded from the project’s page.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "project",
      title: "A project’s page",
      intro: "Its materials and what to buy, its fabric, your progress and diary, and finishing.",
      groups: [
        {
          title: "Materials",
          qs: [
            {
              id: "readiness",
              q: "Is everything there?",
              a: [
                "The strip on top: **N of M ready**, what’s on its way and what’s short. **To buy** shows only what’s still to get.",
                "Each colour’s **Status**: ✓ in hand · → on its way · ! short — and what to do about it, right in the row.",
                "The ready colours fold into one line; click to show them. Nothing left to get: **All there — nothing to buy.**",
                "Once it’s started, the materials sit under the progress, open while something is still to get.",
              ],
              shot: true,
            },
            {
              id: "kit-or-stash",
              q: "From the kit or from my stash",
              a: [
                "**Fabric**, **Floss** and **Beads** each have **From the kit** | **From the stash** in their head.",
                "One colour otherwise: its **From** chip ▸ **Kit** or **Stash**.",
                "From the stash: what you have is set aside for it (in the [queue](projects#queue)’s order), what’s missing goes on the shopping list.",
                "A kit that was short: the colour’s ⋯ ▸ **Add from my stash…** — on top of the kit.",
              ],
            },
            {
              id: "replace-colour",
              q: "Stitching with another colour",
              a: [
                "The colour’s **From ▸ Replace with another colour…**: the closest ones first, your stash first; **Only my stash** narrows it.",
                "Pick one, **Use …**: that colour is set aside and bought instead. Undo in the toast.",
                "A bead for floss works too: each bead becomes a cross in 2 strands (and the other way round).",
              ],
            },
            {
              id: "buy",
              q: "Buying what’s missing",
              a: [
                "In a short row: **Already bought** — got it in a shop, straight into the stash; **Already ordered** — on its way until it comes (− / + its amount).",
                "When it arrives: **Already received**. Not coming after all: ⋯ ▸ **Cancel the order**.",
                "Every open project’s together: [the Ordering view](stash#ordering).",
              ],
            },
            {
              id: "to-get",
              q: "A frame, a charm, a stand",
              a: [
                "The **To get** card: type what it needs besides floss, beads and fabric — “charm 12203 ×2” — and Enter.",
                "Tick **Got it** when you have it; ⋯ has **Not ordered** and remove.",
              ],
            },
            {
              id: "prices",
              q: "What will it cost?",
              a: [
                "**Set prices** under its facts: what you usually pay for a skein, a pack, the fabric — for this project.",
                "Then **To buy** and **All materials** show a sum; **N without a price** if some are missing.",
              ],
            },
          ],
        },
        {
          title: "Fabric",
          qs: [
            {
              id: "project-fabric",
              q: "Which piece of fabric?",
              a: [
                "The **Fabric** card says what it needs (“Any 14 ct fabric · Needs 24 × 24 cm”). From the stash: **Choose fabric…** — your pieces big enough: this fabric, the same count, then others.",
                "A piece of another count or base recounts the floss; the toast says by how much, with Undo.",
                "No piece? **Buy a new piece** — it’s on the shopping list in the size it needs.",
              ],
            },
            {
              id: "over-two",
              q: "Linen or evenweave over two",
              a: [
                "A piece of 25 ct or finer asks: **Over two** (the usual) or over one. Over two halves the count — 36 ct linen is 18 stitches per inch.",
              ],
            },
            {
              id: "other-base",
              q: "Plastic canvas or wood, for one project",
              a: [
                "The fabric card ▸ **Other base…**: fabric, plastic or wood and its count, for this project only.",
                "Plastic and wood come with the kit or are **got separately** — then they wait on **To get** until you have them.",
              ],
            },
          ],
        },
        {
          title: "Progress",
          qs: [
            {
              id: "log-crosses",
              q: "Logging today’s crosses",
              a: [
                "**Today** on the project (or **Add crosses** on its card in focus): crosses, or **%** — where it’s at now. +10, +100, +500 add to the amount, **Add** saves it.",
                "Another day: **Diary ▸ + Add ▸ One day…**, with time and a note if you like.",
                "Many days at once: **+ Add ▸ Several days…** — so many each day, or in all, spread evenly.",
              ],
              shot: true,
            },
            {
              id: "forecast",
              q: "When will it be done?",
              a: [
                "**Forecast**: the date at your pace of the last weeks, and in how many days.",
                "**At [ ] a day**: what if you stitched more (empty, it shows what it takes to finish by the year’s end).",
                "Not started or paused: **≈ N days** at your usual pace — or 400 a day as a first guess.",
                "**By day** | **By week** under the chart.",
              ],
            },
            {
              id: "diary",
              q: "The diary",
              a: [
                "Every day stitched and every change of status, newest first.",
                "✎ puts a day or a date right; the bin takes it out, with Undo.",
                "The first **Started** is the project’s start, the last **Finished** its finish.",
              ],
            },
            {
              id: "share-project",
              q: "A picture to share",
              a: [
                "**Share…** in the progress card: **Story** or **Square**, leave out any part; save the picture or share it.",
                "Only the picture leaves the app.",
              ],
            },
          ],
        },
        {
          title: "Finishing",
          qs: [
            {
              id: "finish",
              q: "Finishing a project",
              a: [
                "Status ▸ **Finished** (or drop it on Finished in the list): what was set aside leaves the stash, the fabric piece is used up. Undo in the toast.",
                "Then a small celebration: **Share…** or **Hooray!**",
              ],
            },
            {
              id: "leftovers",
              q: "Putting the kit’s leftovers in my stash",
              a: [
                "In the celebration: **Add kit leftovers…** — how much is left of each kit colour (floss in metres, beads by count), then **Add to stash**.",
                "Fabric isn’t counted: a big enough leftover piece goes in by hand on Fabrics.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "stash",
      title: "Your stash",
      intro: "Floss, beads and fabric you have: amounts, what’s set aside for projects, and buying what’s missing.",
      groups: [
        {
          title: "What you have",
          qs: [
            {
              id: "stash-where",
              q: "Where’s my stash?",
              a: [
                "**Floss**, **Beads** and **Fabrics** while stitching, each in three views: **Gallery**, **Stash** (amounts) and **Ordering** (what to buy).",
                "On the left: **In my stash**, **To buy**, **On its way**, **Set aside**, **Free**, **Used up** — one at a time, with how many.",
              ],
              shot: true,
            },
            {
              id: "amounts",
              q: "Adding and taking",
              a: [
                "The **Stash** view: press an amount for one more skein. Hold it and slide: up adds, down takes; sideways a skein, 1 m or 0.5 m, farther how many. Let go and it is saved.",
                "Changed your mind: slide off to the side, back onto the button, or press Esc. On phones and tablets this comes later: there, press the amount to open − and +.",
                "A colour’s panel: − and + **skein** · **1 m** · **0.5 m**.",
                "Or go to an amount (Tab) and type: `2` is exactly two skeins, `½` half a skein, `2 + 3m`; `+3m` adds, `−1m` takes. Arrows: ↑ ↓ a skein, ← → a metre. Enter goes to the next row; Esc puts it back.",
                "**Go to no.** jumps to a number. ⋯ in the list’s head undoes this session’s changes.",
              ],
            },
            {
              id: "bead-amounts",
              q: "Beads: packs, single beads, grams",
              a: [
                "Seed beads by the pack; a few loose are counted as 30. Big beads (Treasures, bugles) by piece.",
                "Preciosa by weight, per size: + 5 g, + 10 g — about 91 beads a gram for 10/0, 130 for 11/0.",
              ],
            },
            {
              id: "fabric-pieces",
              q: "Fabric pieces",
              a: [
                "Each piece is its own: **+ piece** ▸ 25 × 35, 35 × 50, 50 × 70 cm or **Other size…**; ✕ takes one out.",
                "A piece set aside for a project is locked; the row says who it’s for.",
              ],
            },
            {
              id: "set-aside",
              q: "Set aside, free, missing",
              a: [
                "The bar by an amount: solid — in hand, hatched — on its way; the whole bar is what your open projects need.",
                "The dot: ✓ the stash covers it · → covered once orders arrive · ! still missing · – free, no project needs it.",
                "A colour’s panel ▸ **In my projects**: who it’s for, in the queue’s order, and what finished ones used.",
              ],
            },
            {
              id: "notes",
              q: "A note on a colour or a fabric",
              a: [
                "Its panel ▸ **Note** — which box, a dye lot. Saved on Enter, with Undo.",
                "It shows under the name in the Stash and Ordering views, and stays even when none is left.",
              ],
            },
          ],
        },
        {
          title: "Buying",
          qs: [
            {
              id: "ordering",
              q: "What do I need to buy?",
              a: [
                "The **Ordering** view: **To order** — what your projects are short of, and what you put on the list yourself — then **On its way**.",
                "Each row: what’s missing, for which project, how much to order; set the amount, then **Already ordered**.",
                "**Copy list** at the bottom — to paste into a shop’s order or a message. One code: press it and it’s copied, here and in a project’s materials.",
              ],
              shot: true,
            },
            {
              id: "on-its-way",
              q: "When an order arrives",
              a: [
                "**Already received**: it’s in the stash. Not coming: ⋯ ▸ **Cancel the order**.",
                "Ordered from one project’s list, it stays with that project; from Ordering, the [queue](projects#queue) decides.",
              ],
            },
            {
              id: "shopping-list",
              q: "Putting something on the list myself",
              a: [
                "A colour’s panel ▸ **Add to shopping list**; on Fabrics, a size and 🛒.",
                "Changing the amount to buy in Ordering puts it on the list too; 0 takes it off.",
              ],
            },
          ],
        },
        {
          title: "Files",
          qs: [
            {
              id: "stash-csv",
              q: "My stash in a spreadsheet",
              a: [
                "⋯ in the list’s head: **Export my floss (CSV)** (beads, fabric likewise) or **Export the whole stash (CSV)**.",
                "**Import from a file…** reads a CSV, ours or another app’s: **Add to what I have**, or replace — orders on their way and pieces set aside stay.",
                "It needs a header row: brand, code and amounts (skeins, metres…).",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "stats",
      title: "My stats",
      intro: "Your stitching by year or by month — and a picture to share.",
      groups: [
        {
          title: "Stats",
          qs: [
            {
              id: "stats-where",
              q: "Where are my stats?",
              a: [
                "**Stats** at the top while stitching.",
                "**Year** or **Month**; a year, or **All time**.",
              ],
              shot: true,
            },
            {
              id: "stats-what",
              q: "What’s counted?",
              a: [
                "Crosses, finished projects, days stitched, the most days in a row, crosses a day on average — and an hour, when you log time.",
                "The graph: **Crosses a day** in a month, **Crosses a month** in a year and all time; each project has its colour.",
                "Under it: the projects of that time; point at a project or a bar to see its part. Then **Finished**, with the fastest one, and the colours and fabrics used most.",
                "A year has the crosses of its days; finished projects, their colours and fabrics count by the finish date.",
              ],
            },
            {
              id: "stats-share",
              q: "My year in a picture",
              a: [
                "**Share…**: **Story** or **Square**, leave out what you like; save the picture or share it.",
                "In **Month**, the month’s picture.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "app",
      title: "Account and settings",
      intro: "Designing or stitching, plans, colours and language.",
      groups: [
        {
          title: "Design or stitch",
          qs: [
            {
              id: "modes",
              q: "Designer or stitcher",
              a: [
                "пташечка has two sides: **designer** — your designs, the editor, floss, fabrics and stitches; **stitcher** — projects, your stash and stats.",
                "With both roles, click the word beside the logo (⇅) to switch: the tabs change, your data stays.",
                "A link to a page of the other side switches to it.",
              ],
            },
            {
              id: "plans",
              q: "Free and Pro",
              a: [
                "Free can do everything. Pro will give more room: 500 designs and 2 GB instead of 20 and 150 MB.",
                "Account menu ▸ **Account** ▸ **Plan**.",
              ],
            },
            {
              id: "themes",
              q: "Colours and language",
              a: ["**☰** ▸ the theme dots (named after DMC floss) and the language. The chart itself never changes colour."],
            },
          ],
        },
      ],
    },
    {
      id: "offline",
      title: "Offline and sync",
      intro: "Installing the app, working without the internet, and how your devices stay in step.",
      groups: [
        {
          title: "The installed app",
          qs: [
            {
              id: "installed",
              q: "Install the app",
              a: [
                "The sync button at the top right ▸ **This device** ▸ **Install the app**. Works in Chrome, Edge or Safari on a computer, Chrome on Android.",
                "It gets its own window and icon and opens without the internet — the same designs, projects and account.",
                "In a browser tab пташечка works too, but needs the internet to open — only this help reads without it.",
              ],
              shot: true,
            },
            {
              id: "pictures-offline",
              q: "Pictures for offline",
              a: [
                "References and scans can be large, so the sync panel asks once: download them **Now**, **On Wi-Fi** or **Only when opened**.",
              ],
            },
            {
              id: "update",
              q: "A new version of the app",
              a: [
                "It downloads by itself. When it’s ready the sync button says **A new version is ready — reload**: click **Reload**. Nothing is lost.",
              ],
            },
          ],
        },
        {
          title: "Offline and sync",
          qs: [
            {
              id: "offline",
              q: "Working without the internet",
              a: [
                "пташечка works offline first: every change is saved on this device at once and goes to your account behind it.",
                "Offline, work as usual. Changes wait on this device; once you’re back they go up by themselves and your other devices get them.",
                "Signed out, everything stays in this browser only.",
              ],
              shot: true,
            },
            {
              id: "sync",
              q: "The sync panel",
              a: [
                "The button at the top right says how it goes: **Synced**, **Syncing…**, **Offline · 3 waiting**. Click it for the panel.",
                "There: when it last synced, what is still waiting, and **Problems** — each with ⋯ for what to do.",
                "**This device**: installing the app, and what is downloaded here. **Other devices**: when each last synced and what it still holds.",
                "**Reset this device…** downloads everything again from your account, if something here looks wrong. Changes that haven’t gone up are lost.",
              ],
              shot: true,
            },
            {
              id: "conflicts",
              q: "The same thing changed on two devices",
              a: [
                "Better not: while offline, change a design, a project or a skein on one device only.",
                "If it happens, a design asks **Changed in two places** — choose which version to go on with; the other is kept in **Versions**.",
                "Anything else keeps your change and a message says so: **Take the one from…** (the other device, with its time) takes the other one, and **Undo** brings yours back; **Restore it** brings back what was removed on the other device.",
              ],
              shot: true,
            },
          ],
        },
      ],
    },
  ],
};
