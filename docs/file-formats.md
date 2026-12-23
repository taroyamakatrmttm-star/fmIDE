# File formats

Every JSON file the apps write carries a `kind` and a `version`. Every file they read goes through one reader — `readFmFile()` in fmIDE, `readKnownFile()` in ExcelExporter — which:

1. identifies the kind (older files without `kind` are recognised by their shape, e.g. a bare macro list);
2. rejects the wrong kind of file with a message saying what it is and where to open it;
3. upgrades older versions one step at a time (`FILE_MIGRATIONS`);
4. asks once, up front, before opening a file saved by a **newer** version (cancel, or open anyway);
5. does the same for nested content: a workspace's system, each template's model.

The part both apps share lives once in `src/shared/file-formats.js`: the versions and upgrade steps of the two kinds both apps read (`SHARED_FILE_VERSIONS`, `SHARED_FILE_MIGRATIONS` for `system` and `fmIDE-workspace`), kind inference (`inferFileKind`) and the version check with step-by-step upgrades (`upgradeFileData`). Each app's `FILE_FORMATS` / `FILE_MIGRATIONS` are built from those plus its own kinds; the messages and nested-content handling stay in each app's reader.

**A node's size** (`w`, `h`): a node in a system or module file that has no size, or one that isn't a positive number, is given the size a new node of its type gets in fmIDE (rectangles and aliases 170 × 64, operators 56 × 56 — wider for word operators, period shifts 56 × 56, block instances and function nodes 190 × 80, whose height fmIDE then fits to their ports). A number written as text (`"200"`) is read as that number. Nothing in the calculation reads a node's size. Older files are unaffected, and no version changed.

## Documents (`.fmide`)

A `.fmide` file is an `fmIDE-workspace` file (same `kind`, same version, same reader) saved with the `.fmide` extension by fmIDE's **File → Save / Save As**. There is no separate format. Opening one with **File → Open…** loads the model and its format presets/roles, adds its templates and macros when not already there, and ignores its shortcuts and ribbon/KeyTips settings. **Import Workspace** of the same file replaces everything, as before. The workspace's `ui` part may carry `documentGroupAdded: true` (a customised ribbon already got the Document group once); older readers ignore it.

## Current versions

| `kind` | Version | What it is | Opened with |
|---|---|---|---|
| `system` | 9 | A whole model (all canvases, periods); v4: a canvas may remember the canvas template it came from; v5: the function definitions its function nodes use; v6: the operators of phase E1 (below); v7: no Excel-only format settings (step 11a, below); v8: the operators of phase E2a (below); v9: `choose` (phase E2b, below) | fmIDE: File → Load System · ExcelExporter |
| `module` | 7 | One canvas; v3: the function definitions it uses; v4: the operators of phase E1; v5: no Excel-only format settings; v6: the operators of phase E2a; v7: `choose` | fmIDE: File → Load Module |
| `fmIDE-workspace` | 17 | Everything: system + templates, format presets, shortcuts, macros; v4: the function library; v5: its system and templates may use the operators of phase E1; v6: its templates and library functions may say which library pack they came from (`origin`, below); v7: no Excel-only format roles or settings; v8: its templates may carry `attachments` (below); v9: its system and templates may use the operators of phase E2a; v10: `choose`; v11: `graphBoards`, the model's fmGraph boards (below); v12: its templates — canvas and system — may carry an fmGraph board (`attachments.graph`, below); v13: `excelLayout`, the model's Excel layout (below); v14: `showcase`, what its showcase viewer shows (below); v15: its recipes may carry `links` (below); v16: `simplified`, what a simplified copy was made from and for (below); v17: a system template may carry a whole Excel layout (`attachments.excel`, below). A **`.fmide` document** is exactly this, with the `.fmide` extension | fmIDE: File → Open… (a document) or Import Workspace (a full replace) · ExcelExporter |
| `fmIDE-templates` | 12 | Saved templates (each holds a module, a system or a recipe), with their families and versions; v4: a template's model may carry function definitions; v5: it may use the operators of phase E1; v6: a template may carry `origin`; v7: a canvas template may carry `attachments` (below); v8: it may use the operators of phase E2a; v9: `choose`; v10: a canvas or system template may carry an fmGraph board (`attachments.graph`); v11: a recipe may carry `links` (below); v12: a system template may carry a whole Excel layout (`attachments.excel`, below) | fmIDE: Templates → Import Templates |
| `fmIDE-functions` | 2 | Function definitions (a library of functions); v2: a definition may carry `origin` | fmIDE: Functions → Import Functions |
| `fmIDE-format-presets` | 2 | Format presets, including the canvas format roles; v2: no Excel-only roles or settings | fmIDE: Format Presets → Import Presets |
| `fmIDE-shortcuts` | 2 | Keyboard shortcut bindings | fmIDE: Keyboard Shortcuts → Import Shortcuts |
| `fmIDE-macros` | 1 | Macros | fmIDE: Macro Builder → Import |
| `fmIDE-preferences` | 1 | Personal settings: shortcut bindings for built-in commands, ribbon layout and Quick Access Toolbar, ribbon collapsed state, KeyTips trigger (fmIDE only) | fmIDE: File → Import Preferences (or Customize Ribbon) |
| `fmIDE-library-pack` | 6 | Templates, recipes and functions to share with other people, with who made them and their licence (below); v2: an item shared again carries the `origin` it came with; v3: a canvas template may carry `attachments`; v4: a canvas or system template may carry an fmGraph board (`attachments.graph`); v5: a recipe may carry `links`; v6: a system template may carry a whole Excel layout | fmIDE: File → Open Library Pack… |
| `fmIDE-excel-mapping` | 13 | ExcelExporter's tab/row layout for one model; v2: any row may carry its own format (`style`) and an `indent` (below); v3: `cfg.sensitivity`, the Tornado and Spider's settings (step 16, below); v4: `cfg.graph`, fmGraph's scenarios copied by Use fmGraph boards… (step 19 B2, below); v5: `cfg.sensitivities`, several sensitivity analyses (step 19 B3a, below); v6: an analysis's `origin` and an input's `show` (step 19 B3b, below); v7: `cfg.graph.sliders`, the Dashboard's sliders (step 19 B4, below); v8: `cfg.graph.charts`, the Dashboard's charts (step 19 B5, below); v9: a Dashboard chart may be a lines chart, `kind: "lines"` (below); v10: a row's own format may carry Excel's own number format code, `style.excelFormat` (below); v11: a Dashboard chart may be fmGraph's Free chart, `kind: "free"` (below); v12: `cfg.freezePanes`, `cfg.negativesInBrackets` and a row format laid over its role, `style.layer` (below); v13: `cfg.periodHeaders`, the period columns headed by the model's period names or counted from the start label (below) | ExcelExporter: Import Mapping JSON |
| `fmIDE-excel-style` | 2 | ExcelExporter's Excel style: how every cell in the workbook looks, by role (step 11a, below); v2: `shade` (below) | ExcelExporter: Import Excel Style |
| `fmIDE-excel-module-layouts` | 2 | ExcelExporter's layouts remembered per module (step 11b, below); v2: the layout of a module's block instances, `instance` (step 11d) | ExcelExporter: Import Module Layouts |
| `fmIDE-graph-board` | 14 | fmGraph's boards: bars, charts and sliders showing one model (step 15, below); v2: the template form, for a template's `attachments.graph` (G5a); v3: the model's named scenarios, `scenarios`; v4: the scenario waterfall, a chart of layout `scenarios`; v5: a bar's or chart's fixed vertical scale, `scale`; v6: a folded slider, `folded`; v7: a board keeping its own slider positions, `ownSliders`; v8: the Tornado and the Spider, charts of layout `tornado` and `spider` (step 18; the template form stays version 2); v9: the shared period, `sharedPeriods` and a bar's or chart's `ownPeriod`; v10: the lines chart, a chart of layout `lines`; v11: the shared colours, `colours`; v12: the common scale, `commonScale` and a bar's or chart's `ownScale`; v13: the Free chart, a chart of layout `free`; v14: a slider at its minimum, one short row, `folded: "min"` (`true` stays Folded) | fmGraph: Boards → Import boards… (or dropped on the page) · ExcelExporter: File → Import fmGraph boards… (its scenarios, Tornado and Spider charts, sliders, bars and charts, below) |
| `fmIDE-showcase` | 2 | What a showcase viewer shows: for one model (its canvases, boards, Play, periods, title, description, author, licence, mark; v2: `simplify`, Simplify to the sliders), or a recipe for many models built alike (below) | fmShowcase (`fmViewer.html`): dropped with the model, or carried in a made viewer; a recipe goes to the tool that makes many viewers |
| `fmIDE-gallery` | 2 | The showcase gallery's list: its title, a line of introduction and its sections (phase V6, below); v2: `guide`, how the series connect, drawn on the page | `tools/build-gallery.js`, from the gallery's folder; never opened by an app |
| `fmIDE-viewer-workbook` | 1 | The Excel workbook a showcase viewer carries, packed, with its cell map (phase V4, below) | fmShowcase: the made viewer's `excel` block; never opened as a file |

## Showcases (`fmIDE-showcase` 2, the showcase viewer)

A showcase says what a viewer shows (`docs/viewer-brief.md`). **It never holds the model**: it sits beside a `.fmide` document or system file and names only canvases (and, in the recipe form, rectangles by name). Read by `src/shared/showcase.js`; the viewer shows every text in it as plain text.

**For one model** (no `form`):

```json
{ "kind": "fmIDE-showcase", "version": 2,
  "id": "loan-basics",
  "title": "How a loan is repaid",
  "description": "Move the rate and the term and watch the interest.",
  "author": "A teacher", "licence": "CC BY 4.0",
  "mark": true,
  "canvases": { "show": ["c1", "c3"], "start": "c1" },
  "boards": { "kind": "fmIDE-graph-board", "version": 12, "active": 0, "boards": [], "scenarios": [] },
  "play": { "from": "Base", "to": "High rate" },
  "periods": { "mode": "range", "from": 0, "to": 9 },
  "excel": { "file": "Loan basics.xlsx" },
  "simplify": { "on": true, "keep": [ { "canvasId": "c3" }, { "canvasId": "c1", "nodeId": "n12" } ], "off": [ { "canvasId": "c1", "nodeId": "n4" } ] } }
```

| Field | Rule (a value that breaks it is left out, and the viewer says so) |
|---|---|
| `id` | Letters, digits and dashes, 1–60. Names a made viewer's file and its gallery address. |
| `title`, `author` | Text, at most 80 characters, on one line (control characters become spaces). |
| `description` | Text, at most 400 characters; line breaks kept. |
| `licence` | Text, at most 60 characters (for example `CC BY 4.0`, or `All rights reserved`): how visitors may reuse the model. |
| `mark` | `true` or `false`: whether "Made with fmIDE" shows; `true` when absent. |
| `canvases.show` | A list of canvas ids (at most 500, no repeats): the canvases the visitor may see, in this order. Absent: every canvas. Ids the model doesn't have are left out. Hiding a canvas only keeps it off the screen: the whole model is inside a viewer. |
| `canvases.start` | A canvas id among those shown: the one the viewer opens on (else the first shown). |
| `boards` | An `fmIDE-graph-board` file of any version up to the current (not its template form): the viewer's Board, read as fmGraph's Import boards reads a file (upgraded one version at a time, a newer version asked about; a widget or board whose rectangles aren't in the model left out and counted). Absent: a `.fmide` document's own `graphBoards`, else no Board. |
| `play` | `from` and `to` (at most 120 characters each): where Play starts — a scenario's name, or `"Base"` for the model's own numbers (so a scenario named Base can't be an end). An end that names no scenario: fmGraph's usual ends. The visitor may pick others, and "My sliders". |
| `periods` | `{ "mode": "range", "from", "to" }`, whole numbers counted from 0, `from` ≤ `to`: the periods shown (cut to the model's last). Visitors cannot change them. With boards they are the boards' shared periods (a bar or chart the author gave its own periods keeps them; the one-period charts show the first) and the canvas shows the first; a rectangle's card shows every one. Absent, with boards: the boards' shared periods as the author set them, and the canvas shows the boards' one period. |
| `excel.file` | The downloaded workbook's file name (characters a file name can't hold become spaces; `.xlsx` added), at most 120. |
| `simplify` | Version 2 (Simplify to the sliders, `docs/simplify-brief.md`): `on` — `true` when the viewer's model and its workbook hold only what the boards' sliders move (anything else is off); `keep` — what is kept anyway, at most 2,000, each a canvas id alone (the whole canvas) or with a rectangle's `nodeId` (ids of at most 200 characters, no repeats; others left out and said); `off` (optional) — the inputs left out, each a `canvasId` and `nodeId`, at most 2,000: their sliders, and every scenario setting one, are left out of the viewer and its workbook. fmIDE reads it to make the viewer and keeps it in the document; the viewer reads it and does nothing with it — its model block is already simplified. Older showcases (v1) have none: the 1 → 2 step changes nothing (sample `formats/showcase-v1.json`); an older viewer asks before opening a v2 file. |

**The recipe form** (`"form": "recipe"`), for making viewers of many models built the same way: `title` (may use `{model}`, the model's file name or title), `description`, `author`, `licence`, `mark`; `boards` in the board file's **template form** (rectangles by name, `form: "template"`); and `auto` (optional) — `sliders: "inputs"` (a slider on each input rectangle, up to 12), `bars: "outputs"` (a bar on each rectangle nothing else reads, up to 12), `range` (1–100, the sliders' reach in % either side; 50 when absent). The viewer refuses a recipe: it is for the batch tool (phase V5, `tools/make-viewers.js`).

Since phase V5 a recipe may also carry (in version 1, and as written still with no `simplify`) (no app writes a recipe, and every reader before V5 refuses one, so nothing older reads these fields wrongly): `canvases` — `show`, a list of canvas **names** (at most 80 characters each, capitals ignored when matched), and `start`, a canvas name — and `play`, `periods` and `excel` as in the one-model form (`excel.file` may use `{model}`). A name a model doesn't have is left out of that model's viewer and listed in the tool's report. A rectangle in the recipe's boards may leave out `canvas` when its name is unique in the whole model (a system template's form; fmGraph's own template form always names the canvas). A canvas template's form (`template: { kind: "module", family }`) places the boards on each canvas made from that template.

**The batch tool's report** (`report.json`, written by `tools/make-viewers.js`, read by nothing in the apps): kind `fmIDE-viewer-report`, version 1 — `made`, `failed`, `withNotes`, `bytes`, `recipe`, `excel`, `seconds`, and `viewers`: one entry per model file, `{ file, id, fileName, title, source ("recipe", "showcase", "boards", "auto" or "logic"), canvases, boards, sliders, bars (names), charts, scenarios, notFound: [{ name, canvas }], canvasesNotFound, excel: { file, size, notes } | { error } | null, size, notes, error }`.

Versions: 1 is the first. A file from a newer version opens only after asking, like every other kind; anything the newer version added is ignored.

**A made viewer** (`<id>.html`, phase V3): the viewer's page (`apps/fmViewer.html`) with its data blocks filled — `<script type="application/json" id="showcase">` the showcase, and `id="model"` the model (a system file) — each JSON text with every `<` written `<`, so nothing in a name can end the block; nothing else of the page changes, so every viewer runs the same script (`fillViewerPage` in `src/shared/showcase.js`). A block is data: the browser never runs a script of that type. Opened in fmIDE by mistake, a made viewer says "That is a showcase viewer, a web page: open it in your browser"; a showcase file says it opens in fmShowcase.

**A viewer with Excel** (phase V4): a third data block, `<script type="application/json" id="excel">`, holds the author's workbook (made once by ExcelExporter, the author's) and its cell map — kind `fmIDE-viewer-workbook`, version 1 (`viewerWorkbookFor`, `readViewerWorkbook`, `cleanCellMap` in `src/shared/showcase.js`), empty in a viewer made without Excel; every `<` written `<` as in the other blocks:

```json
{ "kind": "fmIDE-viewer-workbook", "version": 1, "packed": "deflate-raw", "size": 193022, "workbook": "<base64>",
  "cells": { "case": { "sheet": "Scenarios", "cell": "C2" },
             "cases": [ { "name": "High price", "case": 2, "missing": 0 } ],
             "sliders": [ { "canvasId": "cProfit", "nodeId": "price", "name": "Price", "mode": "set", "periods": { "mode": "all" },
                            "typed": { "sheet": "Dashboard", "cell": "F5" }, "use": { "sheet": "Dashboard", "cell": "I5" }, "rest": null } ] },
  "notes": [] }
```

- `workbook`: the `.xlsx` packed with raw deflate, in base64; `size` its length unpacked (at most 20 MB).
- `cells`, **the cell map**: `case` the Global Case cell (the case the workbook runs: 1 is Base, the model's own numbers), or null when the workbook has no cases; `cases` each scenario's case (2 and up, at most 50), by name, with `missing` the scenario's changes the workbook couldn't hold; `sliders` each Dashboard slider — the rectangle (`canvasId`, `nodeId`, `name`), `mode` (`set` or `shift`, a change by %), `periods` (as the board file writes them), its **Typed** cell, for a set slider its **Use** cell (TRUE makes it count), and `rest`, what a change by % gives with nothing typed (0, unless 0 isn't on its steps). A sheet name is 1–31 characters without `[ ] : * ? / \`; a cell `A1` to `XFD1048576`; at most 40 sliders.
- `notes`: what ExcelExporter left out, in words (at most 40).
- **What the viewer writes** (`excelPatchPlan`, then `patchXlsx` in `src/shared/xlsx-patch.js`): a scenario shown exactly → its case into `case`; anything else → 1 into `case`, and each moved slider's value into its Typed cell (TRUE into Use for a set slider); a change by % whose `rest` isn't 0 gets 0 typed when it isn't moved. Only a number or TRUE / FALSE is ever written, into a cell already in the sheet; nothing else in the workbook changes. A newer version of the block: no ⬇ Excel.

## The Dashboard's charts (`fmIDE-excel-mapping` 8, step 19 B5; lines charts 9; Free charts 11)

ExcelExporter's Layout → Use fmGraph boards… copies the bars and the `columns`, `lines` (version 9) and `flow` charts of the board picked in its window into the layout, `cfg.graph.charts`, in the board's order; at Generate they become Excel charts on the Dashboard, under its sliders:

```
"graph": { …,
  "charts": [
    { "kind": "bar", "title": "", "wide": false, "scale": { "min": 0, "max": 5000 }, "periods": { "mode": "all" },
      "parts": [ { "row": "cProfit|profit", "name": "Profit", "colour": "#0f766e" } ] },
    { "kind": "columns", "title": "In and out", "wide": true, "scale": null, "periods": { "mode": "all" }, "groups": ["In", "Out"],
      "parts": [ { "row": "cProfit|revenue", "name": "Revenue", "group": 0 }, { "row": "cProfit|cost", "name": "Cost", "group": 1 } ] },
    { "kind": "lines", "title": "Trend", "wide": true, "scale": null, "periods": { "mode": "range", "from": 1, "to": 3 },
      "parts": [ { "row": "cProfit|revenue", "name": "Revenue", "colour": "#2563eb" }, { "row": "cProfit|profit", "name": "Profit" } ] },
    { "kind": "flow", "title": "Profit walk", "wide": true, "scale": null, "period": 3,
      "parts": [ { "row": "cProfit|revenue", "name": "Revenue", "role": "start" }, { "row": "cProfit|cost", "name": "Cost", "role": "add", "colour": "#7c3aed" },
                 { "row": "cProfit|profit", "name": "Profit", "role": "total" } ] } ] }
```

- **From a board**: each bar and chart of the board picked, its rectangles matched as a widget's are (by canvas id, node id and name, outside any block); a rectangle not found is left out and counted, and a chart left with none is left out. A bar's `colour` and a part's or step's own colour are kept when `#rrggbb` (written in small letters); a `scale` when both ends are numbers, `min` below `max`; a step's `role` as the board reads it (`start`, `add`, `subtract`, `total`; anything else `add`). A scenario waterfall (layout `scenarios`) is not carried and is counted as such; a Tornado or Spider becomes an analysis (above), not a chart here.
- `kind` `bar`, `columns`, `lines` or `flow`; `title` at most 80 characters; `wide` true or false (a bar narrow unless the board says wide; a chart wide unless the board says narrow); `periods` as a widget's (a bar, columns or lines), `period` from 0 (a flow; a period the model hasn't got reads as 0); `groups` the columns' group names (at most 12); `parts` at most 1 (a bar), 12 (lines, a line each), 40 (a flow) or 12 × 30 (columns), each a layout `row`, its `name` (text, at most 60 characters), `colour` when one, a flow's `role` and a column part's `group` (the index of its group; a part naming no group is dropped). At most 40 charts.
- **In the workbook**: on the Dashboard, under the sliders, each row of charts one wide chart (columns A–L) or two narrow ones (A–D and E–L). The data tables sit beside the charts from column N (labels in N, figures from O, columns of their own width), each beside its chart, its title on a row of its own above the names. A bar is a column chart of its row over its periods; lines are an Excel line chart, one series per part straight from its row over the chart's periods (categories the tab's row 2), its points marked, in its colour; columns are stacked columns, one series per part — with several groups, from a table beside the charts with a column per period and group, each part's cells only in its group's columns. A flow is a stacked-column waterfall over helper rows beside it: Value (a link to the step's row in `period`), From and To (the running total: a start or total step from 0 to its value; an add or subtract step from the To before, up or down by its value), Above 0 and Below 0 (what shows on each side of 0), Base (hidden, a series with no fill) and Total, Rise and Fall above and below 0 (a start or total step is a Total; an add or subtract step a Rise when To ≥ From, else a Fall). Every cell is a formula, so the charts follow the sliders and the Global Case; every series also carries fmIDE's numbers, shown until Excel recalculates. The title, names and colours are written as text and checked colours; `scale` becomes the value axis's minimum and maximum. A part whose row is left out of the workbook, or is a constant, is left out (and said at Generate).
- Read through `cleanGraphCopy`, then `reconcileGraph`: a part whose row is gone is dropped, and a chart left without parts. A version 7 file has none (the upgrade step changes nothing); an older ExcelExporter asks before opening version 8 and ignores them.
- **Version 9** (19 October 2026): a chart may be of `kind` `lines`, from fmGraph's lines chart (board file 10). A version 8 file has none (the upgrade step changes nothing); an older ExcelExporter asks before opening version 9 and leaves a lines chart out (it drops a kind it doesn't know).
- **Version 11** (27 October 2026, phase F3 of `docs/fmgraph-free-chart.md`): a chart may be of `kind` `free`, from fmGraph's Free chart (board file 13):

  ```
  { "kind": "free", "title": "Balance sheet and cash", "wide": true, "scale": null, "period": 0,
    "pieces": [ { "name": "Asset", "column": 0, "sits": { "on": "zero" } },
                { "name": "L + Eq", "column": 1, "sits": { "on": "zero" }, "check": 0 },
                { "name": "CFI", "column": 5, "sits": { "on": "end", "of": 3 }, "minus": true },
                { "name": "Target", "column": 8, "sits": { "on": "level", "value": 400 } } ],
    "parts": [ { "row": "c|eb", "name": "Cash EB", "colour": "#e8e83a", "piece": 0 }, { "row": "c|ppe", "name": "Gross PPE", "piece": 0 }, … ] }
  ```

  `period` from 0 (a period the model hasn't got reads as 0). `pieces` at most 40, in order, read from the board as fmGraph reads them (the board file's version 13 rules, below: `of` and `check` naming no other piece read as on zero and none, a loop on zero, two pieces in one column with neither resting on the other — the later moves on — and a missing column the next free one); here `of` and `check` are a piece's place in the list (0, 1…), not its id. `name` at most 60 characters; `column` 0–39; `sits.on` `zero`, `top`, `end` (with `of`) or `level` (with `value`, cut to ±1,000,000,000); `minus` only when true; `check` only when set. `parts` each a layout `row`, its `name`, `colour` when one and its `piece` (a part naming no piece, or past 30 in its piece, is dropped). Read again through the same rules (`cleanGraphFreePieces`). A chart needing more than 255 series (two per piece, four per rectangle) is not carried: counted in the window, and not written at Generate.
  **In the workbook**: stacked columns, one category per grid column (0 to the last used, empty ones included, named by the pieces standing there in the order they stack). Beside it from column N, three tables of formulas: the pieces, a column each (Column, Sits, Value, Up, Down, Sits at, Top, Bottom, End, Check ✓ / ✗, Filler above 0, Drawn up to, Filler below 0, Drawn down to, Overlaps); the rectangles, a row each (Value — a link to its row in `period`, turned round with Minus — From, To, Above 0, Below 0; positives going up from where the piece sits and negatives down, in order); the chart's series, a row each with a column per grid column. Per piece, in the order Excel stacks them (in a column, a piece after those it rests on, through any chain), a hidden filler above 0 and one below 0 (from 0, or what the piece under it was drawn to, to the piece); per rectangle four series — above 0 while negative, above 0 while positive, below 0 while positive, below 0 while negative — so a rectangle changing sign keeps its place. A piece hanging back into the one under it is drawn just beyond it and its Overlaps cell reads "overlaps". A rectangle's colour on its four series (Excel's own Office colours in turn when the board gives none); the key lists each rectangle once. A version 10 file has none (the upgrade step changes nothing); an older ExcelExporter asks before opening version 11 and leaves a Free chart out.

## The Dashboard's sliders (`fmIDE-excel-mapping` 7, step 19 B4)

ExcelExporter's Layout → Use fmGraph boards… copies the sliders of every board (a document's `graphBoards`, or a board file of versions 1 to 8, below) into the layout, `cfg.graph.sliders`; at Generate they become the Dashboard tab, the workbook's first:

```
"graph": { "from": ["Profit board"], "board": "Profit board", "scenarios": [],
  "sliders": [
    { "row": "cProfit|price", "name": "Price", "mode": "set", "periods": { "mode": "all" }, "min": 5, "max": 15, "step": 0.5 },
    { "row": "cProfit|volume", "name": "Volume", "mode": "shift", "periods": { "mode": "one", "p": 3 }, "min": -50, "max": 50, "step": 1 } ] }
```

- At most 40, in order (the board's order; a later board's after). Each on a layout row: `row`, the input rectangle's row id (only an input outside any block, as a scenario's setting); `name` the rectangle's name when copied (at most 60 characters); `mode` `set` (the input's number) or `shift` (a change by that many %); `periods` as a board's; `min`, `max` and `step` numbers no bigger than 10¹⁵ either way, `min` below `max`, `step` above 0 — a slider without such a range is left out. A slider like one before it (the same `row`, `mode` and `periods`) is left out.
- **From a board**: the sliders of every board, matched as a scenario's settings are; like sliders on several boards are copied once, with the first one's range. A board slider without a usable range gets one, as fmGraph would show it: a change by % from −50 to +50 in steps of 1; a set slider 20 round steps (1, 2 or 5 × a power of ten) either side of fmIDE's number in its first period.
- **In the workbook**: the Dashboard's row per slider — the name (a link to the input's Inputs-tab row), periods, kind, a scroll bar, Position (its linked cell, 0 to (`max` − `min`) / `step`, at most 30,000; past that the step written is (`max` − `min`) / 30,000), Typed, Value = `IF(ISNUMBER(Typed), Typed, MIN(Max, Min + Position × Step))`, a Use check box and its TRUE / FALSE cell (set sliders only, off), Min, Max, Step. A set slider starts on the step nearest fmIDE's number in its first period, a change by % on the step nearest 0. The input's own Inputs-tab row lays each slider over its Global Case's pick (or a base row), in order and only in the slider's periods: set `IF(Use=TRUE, Value, …)`, change `(…)*(1+Value/100)`; the sensitivity parts come after.
- Read through `cleanGraphCopy`, then `reconcileGraph`: a slider whose row is gone, or is no longer an input that can be moved, is dropped. A version 6 file has none (the upgrade step changes nothing); an older ExcelExporter asks before opening version 7 and ignores them.

## Several sensitivity analyses (`fmIDE-excel-mapping` 5, step 19 B3a)

ExcelExporter's Sensitivity panel holds a list of analyses, `cfg.sensitivities`; each is the Tornado and Spider's settings (below) plus a `name`, and writes its own Sensitivity tab, Data Table and charts:

```
"sensitivities": [
  { "name": "Sensitivity", "enabled": true, "outputs": ["c1|n3"], "period": 0, "steps": 5, "charts": "tabs",
    "variables": [{ "row": "c1|n1", "by": "percent", "low": -10, "high": 10 }] },
  { "name": "Volume only", "enabled": true, "outputs": ["c1|n3"], "period": 0, "steps": 2, "charts": "sheet",
    "variables": [{ "row": "c1|n2", "by": "amount", "low": -2, "high": 1 }] } ],
"sensitivity": { "enabled": true, "outputs": ["c1|n3"], "period": 0, "steps": 5, "charts": "tabs",
  "variables": [{ "row": "c1|n1", "by": "percent", "low": -10, "high": 10 }] }
```

- At most 10, in order; anything that isn't an object is left out. Each is read through `cleanSensitivity`, as below.
- `name`: the analysis's tab name (made unique in the workbook) — text, control characters turned to spaces, outer spaces trimmed, at most 31 characters; none gives "Sensitivity" for the first and "Sensitivity n" for the n-th.
- `sensitivity`: a copy of the first analysis without its name (step 16's form; the defaults, off, when there is none), written for an older ExcelExporter and never read once `sensitivities` is there.
- In the workbook, an input several analyses move has one row: its base × (1 + the sum of their % parts) + the sum of their amount parts, each part 0 unless its own tab's Input moved cell names the input.
- A version 4 file has one `cfg.sensitivity`: the upgrade step makes it the first analysis, named "Sensitivity", and keeps it as it is. An older ExcelExporter asks before opening version 5 and reads only the copy, the first analysis.
- **Version 6** (step 19 B3b): an analysis made by Layout → Use fmGraph boards… from a board's Tornado and Spider charts carries `"origin": "fmGraph"` (using the window again replaces those only; anything else is dropped), and a variable may carry `"show": false` (written only when false): listed, Show 0 in Excel, left out of the charts — as fmGraph's `show`. A version 5 file has neither: its analyses are the person's own, every input shown (the upgrade step changes nothing). An older ExcelExporter asks before opening version 6 and ignores both.
- **From fmGraph** (B3b): the picked board's charts of layout `tornado` and `spider` (board file 8), each matched to the model as a widget is — the output, and each input as a scenario's setting (an input rectangle outside any block); a chart whose output isn't found is left out, as is each input not found, all counted. A Tornado and a Spider moving the same inputs alike (same rows, `by`, `low`, `high`, `show`) in the same period become one analysis, their outputs gathered, with the Spider's `steps` (else 5); any other chart is an analysis of its own; named after the first chart's title, else "Sensitivity - " and its output. At most 10 analyses in all; the rest are listed and not added.

## fmGraph's scenarios in the layout (`fmIDE-excel-mapping` 4, step 19 B2)

ExcelExporter's Layout → Use fmGraph boards… copies the scenarios of a model's fmGraph boards (a document's `graphBoards`, or a board file of versions 1 to 8, below) into the layout, `cfg.graph`; the workbook is made from this copy, never from the board file:

```
"graph": { "from": ["Profit board", "Second board"], "board": "Profit board",
  "scenarios": [ { "name": "Mixed", "settings": [
    { "row": "cProfit|price", "name": "Price", "mode": "set", "periods": { "mode": "range", "from": 1, "to": 2 }, "value": 12 },
    { "row": "cProfit|volume", "name": "Volume", "mode": "shift", "periods": { "mode": "one", "p": 3 }, "value": -5 } ] } ] }
```

- `from`: the boards' names; `board`: the one picked (names at most 60 characters, at most 20).
- `scenarios`, in order (at most 50; names at most 40 characters, unique with capitals and outer spaces ignored): each a `name` and its `settings` (at most 40), each on a layout row — `row`, the input rectangle's row id (`canvasId|nodeId`; only an input outside any block), `name` the rectangle's name when copied, `mode` `set` (that number) or `shift` (a change by that many %), `periods` as a board's, and `value`, a number no bigger than 10¹⁵ either way. Settings apply in their order: a set value replaces, a shift changes what is there by %.
- In the workbook: Global Case 1 is Base, then one case per scenario (at most 50 cases); each input a scenario moves gets row scenarios — 1 fmIDE's numbers, then one per different way the scenarios set it (at most 20) — and the case matrix picks them.
- Read with the same checks as a board (kinds, numbers forced, names as text); a setting whose row is gone, or is no longer an input that can be moved, is dropped. A version 3 file has no `cfg.graph`, and reads as none (the upgrade step changes nothing); an older ExcelExporter asks before opening version 4 and ignores the copy.

## The Tornado and Spider's settings (`fmIDE-excel-mapping` 3; one analysis's from version 5)

ExcelExporter's Sensitivity panel (step 16, `docs/step16-sensitivity.md`) keeps its settings in the layout, `cfg.sensitivity`:

```json
"sensitivity": {
  "enabled": true,
  "outputs": ["c1|n3"],
  "period": 0,
  "steps": 5,
  "charts": "tabs",
  "variables": [
    { "row": "c1|n1", "by": "percent", "low": -10, "high": 10 },
    { "row": "c1|n2", "by": "amount", "low": -2, "high": 1 }
  ]
}
```

- `outputs`: row ids (as `rows[].id`) of the rectangles watched, in order — at most 20.
- `period`: the period shown, from 0. `steps`: points between the base and each of Low and High (1–10).
- `charts`: `"tabs"` (each chart on its own tab) or `"sheet"` (on the Sensitivity tab).
- `variables`: the inputs moved, in order — at most 50. `row` is the input's own row id (not its Inputs-tab row); `by` is `"percent"` (Low and High are % changes) or `"amount"` (added); `low` and `high` are numbers (cut to ±1,000,000,000).

Read through `cleanSensitivity`: anything else is dropped or replaced by its default; rows no longer in the model, or no longer an input that can be moved (one inside a block, or on a canvas used as a block), are dropped. A version 2 file has no `sensitivity`: Sensitivity is off.

## Column headings (`fmIDE-excel-mapping` 13; branch `claude/period-headings`)

- **`cfg.periodHeaders`**: `"model"` — each period column is headed by the model's own period name (`periods` in the system file: text or a number, spaces folded, at most 60 characters; anything else, or an empty name, reads as `Period n`), unless every name is still fmIDE's own `Period 1`, `Period 2`…, when the columns are counted from the start label as before; `"count"` — counted from `cfg.startLabel` and `cfg.frequency`, as every version before. Anything else reads as it would after the 12 → 13 step.
- The 12 → 13 step (and a layout kept in the browser without the field): `"model"` when `cfg.startLabel` is still `2027` (outer spaces ignored, or left out) and `cfg.frequency` is `annual` (or left out), else `"count"` — a layout whose start label or frequency was changed keeps its headings (the owner's choice, 22 December 2026). An older ExcelExporter asks before opening version 13 and then counts from the start label.
- The headings are written as text. The Excel import (step 20) gives the model the workbook's own headings as period names, so a workbook imported and generated again keeps them.

## Readable workbooks (`fmIDE-excel-mapping` 12, `fmIDE-excel-style` 2; branch `claude/excel-readable-layouts-579b0f`)

- **`cfg.freezePanes`** (true or false): freeze rows 1–3 and the label columns on every model tab and the Inputs tab. Anything that isn't `false` reads as true, so an older layout freezes.
- **`cfg.negativesInBrackets`** (true or false): fmIDE's number formats and the fallback are written with negatives in brackets (`#,##0_);(#,##0)`); a row's own Excel number format code and `General` are left as they are. Anything that isn't `true` reads as false.
- **`style.layer: true`** on a row's own format (rectangle rows; below): the format is laid over the look its role gives. Each part is optional and a part left out keeps the role's: `fill`, `font.color`, `font.weight`, `border` (`{ style: "none" }` takes the border off; `{ style: "solid", color, sides }` draws those sides over the role's border, and with `only: true` instead of it), `numberFormat`, `excelFormat`. A layered format holding nothing is not written. A format without `layer` — every file before version 12 — still replaces the role's whole look, so older files look as they did.
- **`shade`** in an `fmIDE-excel-style` file: `"values"` (the default) puts a value row's fill, border and colour on its value cells only — the line name, UOM and the other label-side cells keep only bold and size; `"row"` puts them on every cell, as before. Anything else reads as `"values"`. The 1 → 2 step sets `"row"`, so a style saved before keeps its look.
- The width of column A is not stored: it is worked out from the longest line name (28–60 characters).

The 11 → 12 and 1 → 2 steps change nothing else; an older ExcelExporter asks before opening the new versions and then ignores the new fields.

## A row's own format and indent (`fmIDE-excel-mapping` 2; Excel's own number format code 10)

Set in ExcelExporter's Tree view (🎨, the right-click menu, Alt+Shift+→ / ←). Any row — a rectangle row, a custom row or an Inputs-tab row — may carry:

- `style`: `{ fill, font: { color, weight }, border: { style, color, sides? }, numberFormat?, excelFormat? }`. Colours are `#rrggbb` (anything else is dropped: no fill, or the default colour); `weight` is `"700"` or `"normal"`; `border.style` is `"solid"` or `"none"`; `border.sides` (optional) lists the sides that have a line — `"top"`, `"bottom"`, `"left"`, `"right"`, others dropped — left out it means all four (as in every file written before sides existed) and an empty list means no border; `numberFormat` (rectangle rows only) is `{ kind: "number" | "percent" | "currency", decimals }`, `decimals` a whole number 0–10, currency always `$`. On a custom row it is the row's whole look (as before); on a rectangle row it replaces the fill, font colour, weight and border the format role gives it, and the number format when it has one.
- `style.excelFormat` (version 10; rectangle rows only): Excel's own number format code, as in Excel's Format Cells → Custom — for example `#,##0;(#,##0)`, `"£"#,##0`, `0.0"x"` — written as each period cell's number format exactly, before `numberFormat` and anything else. It is checked (`cleanExcelNumberFormat`): a string of at most 100 characters (Excel allows 255), no control characters, quotes and `[ ]` brackets closed, no `\`, `_` or `*` at the very end, and at most four sections split by a `;` outside quotes and brackets. `General` or empty means none; anything else that fails is dropped (the rest of the row's format is kept). The writer XML-escapes it, and gives each distinct code one custom number format.
- `indent`: a whole number 1–15, the label cell's (column A) indent in Excel, as Excel's Increase Indent makes it. Anything else is read as no indent, and more than 15 as 15.

A version 1 file has neither and opens unchanged. A version 9 file has no `excelFormat` and opens unchanged (the 9 → 10 step changes nothing); an older ExcelExporter reading a version 10 file asks first and leaves the code out.

The module layouts file (`fmIDE-excel-module-layouts` 2) stores a row's own format in the same shape, read through the same check, so it keeps `excelFormat` too; its version stays 2 — the field is optional, a file without it reads as before, and an older ExcelExporter drops it (its row format check keeps only the fields it knows), so nothing breaks either way.

## The Excel look moved to ExcelExporter (`system` 7, `module` 5, `fmIDE-workspace` 7, `fmIDE-format-presets` 2, `fmIDE-excel-style` 1)

Step 11a (decision 9 in `docs/decisions.md`; `docs/format-roles.md`): fmIDE's formats are the canvas look and the number formats; how cells look in Excel is ExcelExporter's own **Excel style**.

- **What older files carried, and what the upgrade drops.** Five Excel-only role presets (`Links`, `Headers`, `Section Headers`, `Labels`, `Notes`), and in any style (a preset's or a rectangle's own): `keepColours` ("Use this fill, font colour & border in Excel too"), `border.sides` (Excel border sides) and `font.excelDefaultSize` ("Use Excel's default font size"). The upgrade step (system v6 → v7, workspace v6 → v7, module v4 → v5, format presets v1 → v2; `dropExcelOnlyPresets` / `dropExcelOnlyNodeStyles` in `src/shared/file-formats.js`) removes exactly those. Everything else in a style stays: `numberFormat`, `fill`, `border` (colour, width, style), `font` (family, size, weight, colour). The templates file and library packs keep their versions: each template's model carries its own version and is upgraded on its own.
- **The format roles** in a file are now `Inputs` and `Calculations` (plus any presets of the person's own). Their number formats still reach Excel.
- **`fmIDE-excel-style` 1**, written by ExcelExporter's **Export Excel Style** and kept in its browser storage under `fmide-excel-style`:

```json
{ "kind": "fmIDE-excel-style", "version": 1,
  "roles": {
    "Inputs": { "fill": "#eff6ff", "font": { "color": "#1e3a8a", "weight": "normal", "size": null },
                "border": { "style": "solid", "color": "#93c5fd", "sides": ["top", "bottom", "left", "right"] } },
    "Links":  { "fill": null, "font": { "color": "#008000", "weight": "normal", "size": null },
                "border": { "style": "none", "color": "#94a3b8", "sides": ["top", "bottom", "left", "right"] } }
  } }
```

  `roles` holds up to seven entries, by role name: `Inputs`, `Calculations`, `Links`, `Headers`, `Section Headers`, `Labels`, `Notes`. For each: `fill` (`#rrggbb`, or `null` for none), `font.color` (`#rrggbb`, or `null` for Excel's automatic colour), `font.weight` (`"700"` bold or `"normal"`), `font.size` (a whole number of points, 6–72, or `null` for the workbook's default), `border.style` (`"none"`, `"solid"`, `"dashed"` or `"dotted"`), `border.color` (`#rrggbb`) and `border.sides` (any of `"top"`, `"bottom"`, `"left"`, `"right"`; an empty list draws no border). A value that is missing or not one of these takes ExcelExporter's default for that role; a role that is missing takes its defaults; other names are ignored.

## Module layouts (`fmIDE-excel-module-layouts` 2, steps 11b and 11d)

ExcelExporter remembers the layout of a module's tab — a canvas added from a canvas template, known by its template family — and uses it again for new layouts of any model holding that module (`docs/step11-excel-output.md`). **Export Module Layouts** writes them all; they are also kept in its browser storage under `fmide-excel-module-layouts`:

```json
{ "kind": "fmIDE-excel-module-layouts", "version": 2,
  "modules": [
    { "family": "3f2a9c1e-7b4d-4e0a-9c3b-5d8e1f2a6b7c", "name": "Sales", "tabName": "Sales plan",
      "rows": [ { "name": "profit", "section": "output", "include": true, "constant": false },
                { "name": "volume", "section": "input", "include": true, "constant": false, "label": "Units sold", "indent": 1 } ],
      "customs": [ { "label": "Top line", "section": "calc", "showPeriodLabels": false } ],
      "sectioned": ["r1", "c0", "r0"],
      "flat": ["r0", "c0", "r1"] } ] }
```

- `family`: the module's template family (8–64 letters, digits and dashes); a file holds at most one entry per family (the last wins), at most 500. `name`: the template's name, for people (at most 200 characters). `tabName`: present when the tab was renamed; it is made a valid sheet name and used only when no other tab has it.
- `rows` (at most 2,000): one per rectangle, by `name` — the rectangle's name in lower case without outer spaces; a name given twice is ignored. `section` is `input`, `calc` or `output` (anything else is `calc`); `include` (false leaves the row out) and `constant` (used only if the rectangle is an input); optional `label` (the row's own label, at most 500 characters), `style` and `indent` as a row's own format in a mapping file (read through the same checks).
- `customs` (at most 500): the custom rows — `label`, `section`, `showPeriodLabels`, optional `style` and `indent`.
- `sectioned` and `flat`: the tab's order with sections on and off, as references to `rows` (`r<index>`) and `customs` (`c<index>`); a reference to nothing, or given twice, is ignored.
- `instance` (version 2, step 11d; optional): the layout of the tabs of the module's **block instances** — the module used as a block. It holds `rows`, `customs`, `sectioned` and `flat` as above, without `tabName`; each row may carry `copy`, which copy of the rectangle it is in a vertical instance: a vintage (a whole number from 1 to 10,000), `"total"` or `"shared"` (absent for the only copy). A row is known by its name and `copy` together; an unknown `copy` drops the row. An entry made by an instance tab alone has empty `rows`, `customs`, `sectioned` and `flat`: it lays out no module tab.
- Version 1 files open unchanged (the upgrade only raises the number); fmIDE's Attach Excel layout… reads both versions.
- Everything in the file is someone else's text: labels and names are only ever shown as text.

## fmGraph boards (`fmIDE-graph-board` 13, step 15)

A board is a view of one model in fmGraph: bars, charts and sliders. A file holds one or more boards (**Export this board**, **Export all boards**); fmGraph keeps the boards of each model in the browser in the same form.

```
{ "kind": "fmIDE-graph-board", "version": 1, "active": 0,
  "boards": [ { "name": "Board",
    "items": [
      { "type": "bar", "canvasId": "cProfit", "nodeId": "profit", "name": "Profit",
        "periods": { "mode": "all" }, "wide": false, "colour": "#0f766e" },
      { "type": "chart", "wide": true, "layout": "columns", "title": "Balance sheet",
        "periods": { "mode": "all" }, "check": true,
        "groups": [ { "name": "Assets", "parts": [ { "canvasId": "cCash", "nodeId": "close", "name": "Closing cash", "colour": "#2563eb" } ] } ] },
      { "type": "chart", "wide": true, "layout": "flow", "title": "Profit", "period": 0,
        "steps": [ { "canvasId": "cProfit", "nodeId": "rev", "name": "Revenue", "role": "start" } ] } ],
    "sliders": [ { "canvasId": "cProfit", "nodeId": "price", "name": "Price", "periods": { "mode": "all" },
      "mode": "set", "min": 5, "max": 15, "step": 0.25 } ] } ] }
```

- A rectangle is named by its canvas id, node id and name (`canvasId`, `nodeId`, `name`): a widget is used only where the open model has that rectangle under that name (capitals and outer spaces ignored), so a board fits the model it was made from, or another built from the same templates. Anything else is left out, and fmGraph says how many.
- `periods`: `{ "mode": "all" }`, `{ "mode": "one", "p": 2 }` or `{ "mode": "range", "from": 0, "to": 3 }` (periods count from 0); a period the model doesn't have reads as all.
- `items` are shown in this order; `wide` takes the whole row (charts start wide, bars narrow). `colour` is `#rrggbb`; anything else is ignored.
- A chart's `layout` is `columns` (`groups` of `parts`, stacked per period, side by side; `check`: whether the groups' totals must agree), `lines` (version 10, below), `free` (version 13, below) or `flow` (a waterfall of `steps` in `period`, each `start`, `add`, `subtract` or `total`; anything else reads as `add`). At most 12 groups, 30 parts a group, 40 steps; titles 80 characters, names 60.
- A slider's `mode` is `set` (the input's number) or `shift` (a change by %), between `min` and `max` in steps of `step`; it goes only on an input rectangle. Where a slider is set to is never saved: a board always opens on the model's own numbers.
- At most 20 boards, 40 bars and charts and 40 sliders a board. `active` is the board shown.
- The form fmGraph kept in the browser before boards had tabs (one board: `bars`, `charts`, `sliders` at the top level, no `boards`) is read as one board, charts first.
- **Named scenarios** (version 3): a file of all of a model's boards (Export all boards, the browser, a document's `graphBoards`) may carry the model's scenarios, in order — each a `name` and where sliders were when it was saved:

  ```
  "scenarios": [ { "name": "High price",
    "sliders": [ { "canvasId": "cProfit", "nodeId": "price", "name": "Price", "mode": "set", "periods": { "mode": "all" }, "value": 13 } ] } ]
  ```

  Rectangles are named as above; a setting is kept only on an input rectangle of the open model, with a `value` that is a number (`mode` `shift`: a change by that many %). Names are at most 40 characters and unique (capitals and outer spaces ignored: a later one with a used name is left out); at most 50 scenarios and 40 settings each. A file of one board carries none, nor does the template form. Importing adds the scenarios whose names aren't used yet. Versions 1 and 2 read as before (the upgrade steps change nothing); an older fmGraph asks before opening version 3 and ignores the scenarios.

- **The scenario waterfall** (version 4): a chart `{ "type": "chart", "wide": true, "layout": "scenarios", "title": "…", "period": 1, "outputs": [ { "canvasId": "cProfit", "nodeId": "profit", "name": "Profit" } ], "scenarios": ["sc01", "sc02"] }` — up to 6 outputs, named like any rectangle; `scenarios` the names it goes through (in the order of the file's `scenarios`), absent for every one; a name with no scenario is shown as gone. Never in the template form. Version 3 files read as before; an older fmGraph asks before opening version 4 and shows a scenario waterfall as an empty chart.

- **A fixed vertical scale** (version 5): a bar or chart may carry `"scale": { "min": 0, "max": 5000 }` — drawn from `min` to `max` instead of stretching to the numbers shown (Auto, when absent). Both must be numbers no bigger than 10¹⁵ either way, `min` below `max`; anything else reads as Auto. A scenario waterfall's scale is shared by all its outputs. Never in the template form. Version 4 files read as before (every widget on Auto); an older fmGraph asks before opening version 5 and ignores the scale.

- **A folded slider** (version 6): a slider may carry `"folded": true` — shown as its name, track and number only; absent when unfolded, and anything but `true` reads as unfolded. Never in the template form. Version 5 files read as before (every slider unfolded); an older fmGraph asks before opening version 6 and shows every slider unfolded.

- **Own slider positions** (version 7): a board may carry `"ownSliders": true` — it keeps its own slider positions instead of sharing them with the other boards (the default, when absent; anything but `true` shares). Positions themselves are still never saved. Never in the template form. Version 6 files read as before, every board sharing; an older fmGraph asks before opening version 7 and gives each board its own positions, as it always did.

- **The Tornado and the Spider** (version 8, step 18, `docs/step18-fmgraph-sensitivity.md`): a chart of layout `tornado` or `spider`, for one output and the inputs moved:

  ```json
  { "type": "chart", "wide": true, "layout": "tornado", "title": "What moves Profit",
    "output": { "canvasId": "cProfit", "nodeId": "profit", "name": "Profit" }, "period": 2, "steps": 5,
    "colour": "#2563eb", "colour2": "#d97706",
    "inputs": [ { "canvasId": "cProfit", "nodeId": "price", "name": "Price", "by": "percent", "low": -10, "high": 10 },
                { "canvasId": "cProfit", "nodeId": "rate", "name": "Tax rate", "by": "amount", "low": -0.01, "high": 0.01, "show": false, "colour": "#7c3aed" } ] }
  ```

  The same meanings and limits as ExcelExporter's `cfg.sensitivity` (above): `period` from 0 (anything else 0); `steps` the Spider's points between the base and each of Low and High, a whole number 1–10 (anything else 5; a Tornado keeps it for a switch to Spider); `inputs` at most 50, in order, each an input rectangle of the open model by the shared rule (`src/shared/input-rule.js`) — one that isn't, isn't in the model, or is listed twice is left out and counted; `by` `"amount"` (added) or `"percent"` (anything else); `low` and `high` numbers (text that is a number is read as one), cut to ±1,000,000,000, else −10 / +10 (percent) or −1 / +1 (amount). `show: false` keeps an input listed but leaves it out of the drawing (written only when false). `colour` / `colour2`: the Tornado's Low and High bars; an input's `colour`: its Spider line (`#rrggbb`, anything else dropped). `output` names a rectangle as every widget does; a chart whose output isn't in the model is left out and counted; one with no `output` is kept, empty. Measured around the board's slider positions (never saved). Read through `cleanChart` (`src/fmgraph/js/04b-charts.js`). Never in the template form. Version 7 files read as before; an older fmGraph asks before opening version 8 and shows these charts as empty column charts (it reads a layout it doesn't know that way).

- **The shared period** (version 9, 18 October 2026): the file may carry the model's shared period, `"sharedPeriods": { "periods": { "mode": "range", "from": 1, "to": 3 }, "period": 3 }` — `periods` (all, one or a range, as a bar's) for bars and Columns charts, `period` (from 0) for the one-period charts (Waterfall, Scenario waterfall, Tornado, Spider); read through the same checks as a bar's periods (anything unreadable: all periods, period 0). A bar or chart following it carries nothing new; one keeping its own periods carries `"ownPeriod": true` (anything but `true` follows). **Every bar and chart still writes the periods it shows** (`periods` / `period`), following or not, so a reader that knows nothing of the shared period (ExcelExporter, an older fmGraph) reads the right periods. Sliders are not part of it. Never in the template form. Files before version 9 read with every bar and chart keeping its own periods, and the shared period all periods and period 0; an older fmGraph asks before opening version 9 and shows each chart with the periods it last showed.

- **The lines chart** (version 10, 19 October 2026): a chart of layout `lines` — several rectangles over the periods, a line each:

  ```json
  { "type": "chart", "wide": true, "layout": "lines", "title": "Trend", "periods": { "mode": "range", "from": 1, "to": 3 },
    "lines": [ { "canvasId": "cProfit", "nodeId": "rev", "name": "Revenue", "colour": "#2563eb" },
               { "canvasId": "cProfit", "nodeId": "profit", "name": "Profit" } ] }
  ```

  `periods` as a bar's (it follows the shared period like a Columns chart unless it carries `"ownPeriod": true`, and always writes the periods it shows); `lines` at most 12, in order, each a rectangle named as every widget names one, its `colour` when `#rrggbb` (anything else dropped); a line on a rectangle the open model hasn't got is left out and counted, and a chart that named some, none of them in the model, is left out. `scale`, `wide` and `title` as any chart's. Read through `cleanChart` (`src/fmgraph/js/04b-charts.js`). Never in the template form. Version 9 files read as before (the upgrade step changes nothing; the 8 → 9 step still marks older files' bars and charts as keeping their own periods); an older fmGraph asks before opening version 10 and shows a lines chart as an empty column chart. ExcelExporter (`readGraphBoards`, versions 1–10) draws it on the Dashboard as an Excel line chart (above).

- **Shared colours** (version 11, 26 October 2026): a rectangle has one colour on every board of the model — its slider, its bars, and every Columns, Lines, Waterfall and Spider chart that shows it. The file of a model's boards carries the colours someone chose, `"colours": [ { "canvasId": "cProfit", "nodeId": "rev", "name": "Revenue", "colour": "#2563eb" } ]` (always written, empty when none; rectangles named as every widget names one, at most 2,000, a rectangle listed twice keeps its first, a colour not `#rrggbb` or a rectangle the open model hasn't got left out). A rectangle with no chosen colour has an automatic one: the chart colours (`#0f766e`, `#2563eb`, `#d97706`, `#7c3aed`, `#db2777`, `#0891b2`, `#65a30d`, `#9f1239`) in the order rectangles first appear in Columns, Lines and Spider charts, board by board, chart by chart; one in none of those has none (a bar the usual colour). A waterfall step takes only a chosen colour (otherwise its colour says up, down or total); the Tornado's `colour` / `colour2` and the scenario waterfall stay the chart's own. **Every bar, part, step and line still writes the colour it shows** (`colour`: a bar, part, line or Spider input its chosen or automatic colour; a waterfall step or a Tornado input only a chosen one), so a reader that knows nothing of shared colours (ExcelExporter, an older fmGraph) shows the same colours; a file with `colours` is read from it alone, those widget colours ignored. A file without `colours` — version 10 or before, and the template form (still version 2, whose widgets carry only the chosen colours) — keeps its colours on its widgets, and fmGraph takes them into the shared ones: the first in board order, then the order on the board (a chart's in its own order) wins, a rectangle that already has a colour in the open model keeps it, and a note says how many rectangles had another colour somewhere. The 10 → 11 upgrade step changes nothing. An older fmGraph asks before opening version 11 and shows each widget's colour as its own. ExcelExporter (`readGraphBoards`, versions 1–11) reads the widgets' colours as before.

- **The common scale** (version 12, 27 October 2026): one vertical scale for every bar and chart on every board of the model, which any of them can leave. The file carries it, `"commonScale": { "mode": "fixed", "min": 0, "max": 20000 }` — `mode` `own` (Each its own: every bar and chart on its own `scale`, as before), `auto` (Auto for all: one range taking in every follower's numbers on the board shown, and zero) or `fixed` (Fixed for all, with `min` below `max`, each a number within ±10¹⁵, as a `scale`); always written; missing or anything unreadable is `own`. A bar or chart following it carries nothing new; one keeping its own carries `"ownScale": true` (anything but `true` follows). Bars and Columns, Lines, Waterfall and Scenario waterfall charts follow; the Tornado and the Spider always keep their own (no `ownScale` written). **Every follower still writes the scale it shows** (`scale`): under Fixed for all the common `min` and `max`; under Auto for all the range its board's followers show as the file is written (on that board's slider positions), rounded outwards to two significant figures of its span, as 📏 Fix at current scale rounds it — so a reader that knows nothing of the common scale (ExcelExporter, an older fmGraph) draws the same axes; while the common scale is on, a follower's own `scale` is read but not shown. Never in the template form. Files before version 12 open with Each its own, so every bar and chart shows the scale it had (the 11 → 12 upgrade step changes nothing); turning the common scale on then makes every bar and chart follow it. Importing a board file adds its boards, not its common scale (as with the shared period). An older fmGraph asks before opening version 12 and shows each widget on the scale it wrote. ExcelExporter (`readGraphBoards`, versions 1–12) reads each chart's `scale` as before.

- **The Free chart** (version 13, 27 October 2026, phase F1, `docs/fmgraph-free-chart.md`): a chart of layout `free` — columns and waterfalls together in one period, made of pieces:

  ```json
  { "type": "chart", "wide": true, "layout": "free", "title": "Balance sheet and cash", "period": 0,
    "pieces": [
      { "id": "p1", "name": "Asset", "column": 0, "sits": { "on": "zero" },
        "parts": [ { "canvasId": "cBS", "nodeId": "cash", "name": "Cash", "colour": "#0f766e" } ] },
      { "id": "p2", "name": "L + Eq", "column": 1, "sits": { "on": "zero" }, "check": "p1",
        "parts": [ { "canvasId": "cBS", "nodeId": "loan", "name": "Loan" } ] },
      { "id": "p3", "name": "CFI", "column": 3, "sits": { "on": "end", "of": "p2" }, "minus": true,
        "parts": [ { "canvasId": "cCF", "nodeId": "cfi", "name": "CFI" } ] },
      { "id": "p4", "name": "Target", "column": 4, "sits": { "on": "level", "value": 100 }, "parts": [] } ] }
  ```

  `period` from 0, following the shared period unless `"ownPeriod": true`, as the other one-period charts. `pieces` at most 40, in order; each a stack of at most 30 rectangles, named as every widget names one, its `colour` the one it shows (as a Columns chart's parts). `sits.on` is `zero`, `top` (on top of the piece `of`: from its highest point, or its lowest when it only goes down), `end` (where the piece `of` ends: where it sits plus its total) or `level` (at `value`, a number cut to ±1,000,000,000; numbers as text are read as numbers); anything else reads as `zero`. `column` a whole number 0–39 (anything else: the next free column); `minus` true turns the piece's sign round (absent otherwise); `check` another piece's `id` whose end this piece's total should equal. An `of` or `check` naming no piece (or the piece itself) reads as on zero and none; pieces resting on each other in a loop are put on zero and counted; two pieces in one column, neither resting on the other (through any chain), move the later one to the next free column, counted; ids are made again when read and written as they are then. Names 60 characters, the title 80. Rectangles the open model hasn't got are left out and counted. Never in the template form. The 12 → 13 step changes nothing; an older fmGraph asks before opening version 13 and shows a Free chart as an empty Columns chart. ExcelExporter reads version 13 with its own reader and, since phase F3, draws a Free chart on the Dashboard (`fmIDE-excel-mapping` 11, above).

### Boards for a template (`fmIDE-graph-board` 2, step 15 G5a; still 2 in versions 3 to 10)

fmGraph's **Boards → Export for a template…** writes the same file in its **template form**: a template gets new ids each time it is used, so rectangles are named by their name (capitals and outer spaces ignored), and, for a system template, their canvas's name — never by id:

```
{ "kind": "fmIDE-graph-board", "version": 2, "form": "template",
  "template": { "kind": "module", "family": "3f2a9c1e-…", "name": "Sales" },
  "active": 0,
  "boards": [ { "name": "Board",
    "items": [ { "type": "bar", "name": "Revenue", "periods": { "mode": "all" }, "wide": false } ],
    "sliders": [ { "name": "Price", "periods": { "mode": "all" }, "mode": "set", "min": 0, "max": 20, "step": 1 } ] } ] }
```

- `template.kind` is `module` (a canvas template: `family` and `name` say which; only that canvas's rectangles, each `{ "name" }`) or `system` (a system template: the whole model; each rectangle `{ "canvas", "name" }`). Charts' parts and waterfall steps name rectangles the same way; everything else is as in a board for one model.
- A rectangle whose name is used twice on its canvas, or whose canvas's name is used twice in the model, can't be found again by name: it is left out, as is (for a canvas template) one on another canvas, and fmGraph says how many.
- fmGraph doesn't import a template board as a model's board; fmIDE attaches it to a template (`attachments.graph`, below). Version 1 files are boards for one model and read as before (the upgrade step changes nothing); an older fmGraph asks before opening version 2.

### Boards in a document (`fmIDE-workspace` 11, step 15 G3b)

A workspace — and so a `.fmide` document — may carry `graphBoards`: an `fmIDE-graph-board` file (as above, the whole object) holding its model's boards.

- **fmIDE never reads what is inside.** It keeps `graphBoards` as it came when it is an object of kind `fmIDE-graph-board`, plain data (objects, lists, text, finite numbers, true / false, null), at most 16 deep and 1 MB as JSON text (`cleanGraphBoards`, `GRAPH_BOARDS_LIMITS` in `src/shared/fmide-files.js`); anything else is dropped.
- It belongs to the model: opening a document or importing a workspace takes the file's (or none); opening a system file and New have none; saving and the autosave write it when there is one.
- fmGraph opened from fmIDE gets it with the model and shows it instead of the boards the browser keeps for that model (when it shows anything for this model); each change to the boards in fmGraph goes back to fmIDE, which keeps it and marks the document unsaved. fmGraph opening a `.fmide` or workspace file shows its `graphBoards` the same way. fmGraph reads it with its own checks (`cleanBoards`), as any board file.
- Older workspaces (v1–v10) have none; the upgrade step changes nothing. An older fmIDE or ExcelExporter asks before opening a v11 file. ExcelExporter reads `graphBoards` with its own reader only when the person chooses Layout → Use fmGraph boards… (step 19 B2, `fmIDE-excel-mapping` 4 above); fmIDE sends them to an ExcelExporter it opened, with the model.

### The Excel layout in a document (`fmIDE-workspace` 13, step 20)

A workspace — and so a `.fmide` document — may carry `excelLayout`: an `fmIDE-excel-mapping` file (as above, the whole object, `kind` and `version` included) holding ExcelExporter's layout of its model — tabs, rows in order, label rows, Include / Constant, row formats, the Inputs tab, sensitivity and fmGraph's copies.

- **fmIDE never reads what is inside.** It keeps `excelLayout` as it came when it is an object of kind `fmIDE-excel-mapping`, plain data, at most 16 deep and 4 MB as JSON text (`cleanExcelLayout`, `EXCEL_LAYOUT_LIMITS` in `src/shared/fmide-files.js`); anything else is dropped.
- It belongs to the model, as `graphBoards` does: opening a document or importing a workspace takes the file's (or none); opening a system file and New have none; saving and the autosave write it when there is one.
- ExcelExporter opened from fmIDE gets it with the model; each change to the layout there goes back to fmIDE (`excel:layout`, at most one a second), which keeps it and marks the document unsaved. ExcelExporter opening a `.fmide` or workspace file reads it too.
- ExcelExporter uses it **when the browser keeps no layout of its own for the model** (one for the very same model always wins), read as Import Mapping reads a file (its version upgraded, then checked against the model: rows for rectangles gone are dropped, new ones added at the end of their tab, matched by canvas and node id). The load message says "Its Excel layout came with it."
- ExcelExporter's **Save for fmIDE** (step 20) writes the imported model as a workspace of the current version (`.fmide`; v13 when it came, v14 since the showcase): `system` and `excelLayout`.
- Older workspaces (v1–v12) have none; the upgrade step changes nothing. An older fmIDE or ExcelExporter asks before opening a v13 file.

### The showcase in a document (`fmIDE-workspace` 14, the showcase viewer's phase V3)

A workspace — and so a `.fmide` document — may carry `showcase`: an `fmIDE-showcase` file for one model (above; never the recipe form), what the document's showcase viewer shows. fmIDE keeps it so that making the viewer again (File → Make showcase viewer…) remembers every choice; it holds the boards chosen as they were made, so the batch tool and fmShowcase can use a document's own showcase as it is.

- fmIDE keeps it when it is an object of kind `fmIDE-showcase`, plain data, at most 16 deep and 1.5 MB as JSON text (`cleanDocumentShowcase`, `SHOWCASE_DOC_LIMITS` in `src/shared/fmide-files.js`), read with the showcase's own checks (`cleanShowcase`) and written without the fields those checks leave empty (`showcaseForFile`); one from a newer showcase version is kept as it came; a recipe or anything else is dropped.
- It belongs to the model, as `graphBoards` does: opening a document or importing a workspace takes the file's (or none); opening a system file and New have none; saving and the autosave write it when there is one.
- ExcelExporter and fmGraph read a v14 workspace as before and leave the showcase alone.
- Older workspaces (v1–v13) have none; the 13 → 14 step changes nothing. An older fmIDE, ExcelExporter or fmGraph asks before opening a v14 file.

### What a simplified copy was made for (`fmIDE-workspace` 16, Simplify for inputs)

A workspace — and so a `.fmide` document — made by **File → Simplify for Inputs…** (`docs/simplify-brief.md`) carries `simplified`: what the copy was made from and for, so fmIDE can say so on it.

```json
"simplified": {
  "from": "Lesson model", "made": "2026-11-01T10:00:00.000Z",
  "inputs": [ { "canvasId": "c743", "nodeId": "n59355", "name": "Equity contribution", "min": 0, "max": 100, "step": 0.5,
                "mode": "set", "periods": { "mode": "one", "p": 1 } } ],
  "kept": 154, "total": 528, "runs": 496,
  "fixed":   [ { "canvasId": "c738", "canvas": "Loan Interest", "nodeId": "n1", "name": "Interest rate" } ],
  "removed": [ { "canvasId": "c739", "canvas": "CAPEX Depreciation", "nodeId": "n2", "name": "Capex", "why": "never-moved", "text": "never moved across 496 runs" } ]
}
```

- `inputs`: the inputs and their ranges, as a slider's (`periods` counted from 0; `mode` `set` or `shift`, a % change). `kept` / `total`: the items in the copy and in the model it came from (the aliases plugs make not counted). `fixed`: what stays as a fixed number. `removed`: what went, `why` one of `never-moved`, `zero` (0 in every period, dropped from a + or −), `folded` (a × −1 folded into a minus, or what only it read), `block` (inside a block nothing kept uses), with its words in `text`.
- **Reading** (`cleanDocumentSimplified`, `SIMPLIFIED_LIMITS` in `src/shared/fmide-files.js`): anything but an object is dropped; texts cut short (names 120 characters, words 200), numbers forced to numbers (else 0), `periods` checked, at most 20 inputs, 2,000 fixed and 5,000 removed. fmIDE shows them as plain text only.
- It belongs to the model, as `showcase` does: opening a document or restoring the autosave takes the file's (or none); New and opening a system file have none.
- **`simplifyAlwaysKeep`** (also v16, any document): the ids of the canvases marked **Always Keep When Simplifying** (Model → Canvas), which simplifying keeps whole every time — a list of strings of at most 200 characters, at most 500, no repeats (`cleanSimplifyAlwaysKeep`); an id no canvas has is ignored. It belongs to the model like `simplified`.
- **The copy's Excel layout**: a simplified copy carries the document's `excelLayout` cut to what is left (`simplifyExcelLayout` in `src/shared/simplify.js`, reading only this documented format): a tab with no item row left goes, an item row whose rectangle is gone goes, the Inputs tab's group headings and spacers for a tab gone go, and an empty custom row (no label) stays only when the row just above or below it, among the rows left, is an item row — never two together (per tab and section; per tab when sections are off; the Inputs tab as one). Everything else is kept as it was.
- The model in the copy is an ordinary system: its fixed numbers are value rectangles holding a number per period (`periodValues` when they differ), so every reader of a system reads it as before.
- ExcelExporter and fmGraph read a v16 workspace as before and leave `simplified` alone.
- Older workspaces (v1–v15) have none; the 15 → 16 step changes nothing (sample `formats/ws-v15.json`). An older fmIDE, ExcelExporter or fmGraph asks before opening a v16 file.

## Template attachments (`fmIDE-templates` 7, 10 and 12, `fmIDE-workspace` 8, 12 and 17, `fmIDE-library-pack` 3, 4 and 6; steps 11c and 15 G5a)

A template version may carry **attachments**: data for an output other than fmIDE, which fmIDE keeps with the template but never reads. There are two: `excel` (canvas templates) — the layout ExcelExporter remembers for that module, exactly one entry of an `fmIDE-excel-module-layouts` file (above) — and `graph` (canvas and system templates; step 15 G5a) — an fmGraph board file in its template form (above), with the template's `family` added:

```json
{ "name": "Sales", "kind": "module", "family": "3f2a9c1e-…", "version": 2, "versionId": "…", "note": "", "data": { … },
  "attachments": { "excel": { "family": "3f2a9c1e-…", "name": "Sales", "tabName": "Sales plan", "rows": [ … ], "customs": [ … ], "sectioned": [ … ], "flat": [ … ] } } }
```

- fmIDE keeps `excel` only on a canvas template (`kind: "module"`), and `graph` on a canvas or system template when it says it is a template board for that kind (`kind` `fmIDE-graph-board`, `form` `template`, `version` 2 or later, `template.kind` the template's), when it is plain data (objects, lists, text, numbers, `true` / `false` / `null`), nested at most 12 deep, at most 256 KB written out, and its `family` is the template's own. Anything else is dropped when the file is read (`cleanTemplateAttachments` in `src/shared/fmide-files.js`); the library's checker refuses a pack holding what fmIDE would drop, and any text in it with a hidden character. A version 2 pack is as good as a version 3 one and gets no warning; a version 1 pack is warned about (it lost the credit of items shared again).
- It goes wherever the template goes: workspaces and `.fmide` documents, templates files, library packs, and the next version (Save as new version copies it). A template read into a new family (its family was taken by another kind) loses it. A template already in the library gains the attachment of an imported copy that has one and it lacks. A model (system, module) never carries one.
- fmIDE adds one with **📎 Attach Excel layout…** in the Templates window, from a file ExcelExporter's Export Module Layouts saved: it reads that file's `kind`, `version` and each entry's `family`, and takes the entry of the template's family. ExcelExporter checks the layout itself (`cleanModuleLayout`) when it uses it. ExcelExporter opened from fmIDE can send the same file, holding one entry, straight to fmIDE (**📎 Attach** on a module's tab, **Layout → 📎 Attach to Template…**; the message `excel:attach-layout`), read the same way.
- fmIDE adds a board with **📈 Attach fmGraph board…**, from a file fmGraph's Export for a template… saved (`graphBoardForTemplate`): it reads only its `kind`, `version`, `form`, `template.kind` and, for a canvas template, `template.family` (which must be the template's), and adds the template's `family`. The library's checker also checks the board against the template it comes with: every rectangle it names must be in the template, once (and, for a system template, in the canvas of that name), with at most 20 boards, 40 bars and charts and 40 sliders a board.
- **A system template's Excel layout** (templates 12, workspace 17, pack 6; branch `claude/excel-readable-layouts-579b0f`): `excel` on a system template is a whole `fmIDE-excel-mapping` file (the kind ExcelExporter's Layout → Export Mapping saves, `kind` and `version` included) with the template's `family` added. fmIDE keeps it when it is that kind, of a version it knows (up to 12), plain data, at most 16 deep and 1 MB written out (`SYSTEM_EXCEL_ATTACHMENT_LIMITS`, `excelLayoutForSystem`); it never reads what is inside. **📎 Attach Excel layout…** takes such a file for a system template. Inserting the template with **Replace current model** gives the model that layout (`systemTemplateExcelLayout`, without `family`) as its document's `excelLayout` (`fmIDE-workspace` 13, above); ids are kept on replace, so the layout's rows still name the model's rectangles. Added alongside another model, it is not carried. The library's checker refuses a pack holding what fmIDE would drop.
- Older files have none, and open unchanged; an older fmIDE asks before opening the new versions.

## Limits on a file that is opened

A file someone opens (any kind, in either app) is refused, with a plain message, before anything else reads it, when it is:

- longer than 50 MB of text ("That file is too large to open (51 MB; the limit is 50 MB).");
- nested more than 100 levels deep ("That file is nested too deeply to open…") — real files are under 10;
- holding more than 5,000,000 values in all.

The limits (`FILE_LIMITS`, `fileTextProblem`, `fileDataProblem` in `src/shared/file-formats.js`) keep a hostile file from freezing or crashing the page; before them, a deeply nested file stopped the reader with a stack overflow and no message. The autosave is not checked: it is the person's own work. No format changed.

## Library packs (`fmIDE-library-pack` 3)

A **library pack** is one file of templates, recipes and functions to share with other people (step 8, `docs/step8-community-library.md`). fmIDE writes one with **File → Save as Library Pack…** and reads one with **File → Open Library Pack…**, which shows what it holds before adding anything.

```json
{ "kind": "fmIDE-library-pack", "version": 2,
  "pack": { "id": "5d0e…", "title": "Three statements starter", "author": "Ann Example",
            "licence": "CC-BY-4.0", "description": "…", "tags": ["statements", "tax"], "created": "2026-09-27" },
  "templates": [ { "name": "Income Statement", "kind": "module", "family": "…", "version": 1, "versionId": "…", "note": "", "group": "…", "description": "…", "data": { … } } ],
  "functions": [ { "family": "…", "version": 1, "versionId": "…", "text": "Margin(Revenue, Cost) = …", "description": "", "note": "", "calls": [] } ] }
```

- `pack` says what the pack is and who made it. `id` is a random id (8–64 letters, digits and dashes), new for every pack saved. `title` (at most 120 characters, one line) and `author` (at most 120) are required. `licence` is required and, for now, must be `"CC-BY-4.0"` (Creative Commons Attribution 4.0 International: anyone may use, change and share the items, including commercially, with credit to the author). `description` (at most 2,000 characters), `tags` (at most 10, each at most 40 characters, kept in lower case without duplicates) and `created` (a date, `YYYY-MM-DD`) are optional. The checks live in `src/shared/library-pack.js` (`cleanLibraryPackInfo`).
- `templates` are template versions exactly as in a templates file (families and versions, recipes; each model is read and upgraded like a templates file's). `functions` are function definitions exactly as in an `fmIDE-functions` file. At most 500 of each are read.
- **What a pack carries:** each template, recipe or function picked goes in as the version picked (the latest by default), together with what it needs: the template versions a recipe builds with (a `"latest"` part as the library's latest when the pack is saved; a recipe inside, with its own parts) and every function a function calls, at the version it calls. A template's model carries its own functions, as always. A recipe whose part isn't in the library can't be put in a pack.
- **Reading a pack:** a pack without valid `pack` details (no id, no title, no author, no licence or another licence) is refused and nothing in it is added. Each item is shown with what adding it would do: *new*; *already in your library* (not offered); *adds a version to your …* (its family is one you have — canvases linked to that template will then offer it as an update); or *you have a different … called …* (both are kept). Adding follows the usual import rules for templates and functions: nothing of yours is replaced, and a version whose number your library already uses for something else is added under the next number. Ticking an item also adds what it needs from the pack.
- Every text in a pack is someone else's and is only ever shown as plain text.
- fmIDE saves it named after its title, with the first 8 characters of its pack id in brackets, `<title> (<start of id>).fmide-pack.json` (for example `Three-Statement Model v01 (dab0e7a7).fmide-pack.json`): the title without the characters Windows or macOS refuse in a name (`\ / : * ? " < > |`) or control and invisible characters, spaces collapsed, dots and spaces trimmed from the ends, at most 80 characters; a title with nothing left gives `<pack id>.fmide-pack.json`. The name is not part of the format: any name ending in `.fmide-pack.json` opens, and the community library takes any such name, reading the id from inside the file. (From 4 to 19 October 2026 fmIDE named it `<pack id>.fmide-pack.json`, before that after the title alone.) It is an ordinary JSON file.
- ExcelExporter doesn't read packs: it says to open them in fmIDE.
- **The community library's checker** (`tools/check-pack.js`) reads a pack with the same code as fmIDE (`src/shared/fmide-files.js`) and is stricter: whatever fmIDE would leave out or tidy (a malformed id, a recipe part it would drop, a title with extra spaces, tags not in lower case, recipes that contain themselves or nest more than 8 deep) is an error there, and so are characters that hide or reverse text. A library pack is at most 5 MB.
- **Version 2** (step 8, phase 8b): an item that came from someone else's pack carries its `origin` (below) into a pack of yours, so its author keeps the credit CC BY 4.0 asks for. Version 1 packs had none; they open as before, and every item they add is recorded as the pack's.

## The community library's records (step 8, phase 8c-2)

The community library (a GitHub repository of packs, `docs/step8-community-library.md`) keeps, next to its packs in `packs/` (any name ending in `.fmide-pack.json`, one file per pack id; the site publishes each as `library/packs/<pack id>.fmide-pack.json`), four JSON files that the library's checker reads (`tools/check-pack.js --library`). They are not files the apps open. Accounts are GitHub's numeric user ids (`accountId`), with the login (`account`) beside them for people; dates are `YYYY-MM-DD`; entries are kept sorted by id.

```json
// families.json — who owns each template or function family: the account of its first approved pack
{ "kind": "fmIDE-library-families", "version": 1,
  "families": { "<family id>": { "type": "template", "kind": "module", "accountId": 1001, "account": "ann-example",
                                 "firstPack": "<pack id>", "added": "2026-09-27" } } }
// authors.json — the author name each account shares under
{ "kind": "fmIDE-library-authors", "version": 1,
  "authors": { "1001": { "account": "ann-example", "author": "Ann Example", "added": "2026-09-27" } } }
// packs.json — every approved pack, kept when it is taken down
{ "kind": "fmIDE-library-packs", "version": 1,
  "packs": { "<pack id>": { "accountId": 1001, "account": "ann-example", "added": "2026-09-27",
                            "sha256": "<the file's SHA-256>", "versions": ["<version id of each item, in the pack's order>"] } } }
// checker.json — which fmIDE commit checks the library, and its maintainers
{ "kind": "fmIDE-library-checker", "version": 1,
  "fmide": { "repository": "owner/fmide", "commit": "<full 40-character commit id>" },
  "maintainers": [ { "accountId": 1000, "account": "…" } ] }
```

- `type` is `"template"` (with `kind`: `"module"`, `"system"` or `"recipe"`) or `"function"` (no `kind`).
- The records are only ever added to: an entry, once approved, is never changed or removed (a change of owner is a maintainer's own pull request). A pack taken down leaves its entries, so its ids are never used again — except by that pack's own account, which may share its versions again (19 October 2026).
- `author` follows a pack's author rules (one line, at most 120 characters, no extra spaces); no two accounts share a name (ignoring capitals and spaces).

## The catalogue's list (`fmIDE-library-index` 1, step 8, phase 8c-3)

The build writes the community library's catalogue into the published site (`/library`, `tools/build-library.js`), and with it `/library/index.json`: every approved pack and what it holds. fmIDE's **Browse Library…** (phase 8d) reads it from its own site; it is never opened as a file (opened by hand, fmIDE says where it belongs).

```json
{ "kind": "fmIDE-library-index", "version": 1,
  "packs": [ { "id": "<pack id>", "title": "…", "author": "…", "licence": "CC-BY-4.0", "description": "…", "tags": ["…"],
               "created": "2026-09-28", "added": "2026-09-27",
               "page": "<pack id>", "file": "packs/<pack id>.fmide-pack.json", "bytes": 51658, "sha256": "…", "packVersion": 2,
               "counts": { "templates": 4, "recipes": 1, "functions": 2 },
               "items": [ { "type": "template", "kind": "recipe", "name": "…", "family": "…", "version": 1, "versionId": "…",
                            "group": "…", "description": "…", "note": "…" },
                          { "type": "function", "name": "Margin", "family": "…", "version": 1, "versionId": "…", "description": "",
                            "origin": { "packId": "…", "packTitle": "…", "author": "…", "licence": "CC-BY-4.0" } } ] } ] }
```

- Packs newest approved first (`added`, from `packs.json`), then by title. `created` is the pack's own date (`null` if it has none). `page` and `file` are relative to `/library/`; `bytes` and `sha256` are the pack file's, which is served byte for byte.
- Items grouped as recipes, canvas templates (`module`), system templates, functions, each group in the pack's order. `group` and `note` appear only when the item has them; `origin` only when the item carries one (an item shared again from another pack has that pack's). `board: true` (step 15 G5c) when a canvas or system template carries an fmGraph board (`attachments.graph`): Browse Library then offers **Try in fmGraph** for it. An optional field that older fmIDE ignores, so the version stays 1; any value but `true` reads as no board.
- Every text comes from the packs: anything reading this file must treat it as untrusted, like a pack. The file holds no build date or account, so the same library always gives the same file.
- **How fmIDE reads it** (`readLibraryIndexData`, `cleanLibraryIndexEntry`): at most 10 MB and 5,000 packs. An entry is left out whole when its details fail the pack rules (`cleanLibraryPackInfo`), `page` isn't its id or `file` isn't `packs/<id>.fmide-pack.json`, `bytes` isn't a whole number from 1 to 5 MB, `sha256` isn't 64 lower-case hex digits, `packVersion` isn't a whole number, an item has an unknown type or kind, no ids, no name or a bad `origin`, `counts` don't match the items, a text holds a hidden character (one that changes the direction of text, is invisible or is a control character), or its id came earlier in the list. The address of a pack is always built from its id, never taken from `file`. The pack fetched must have exactly `bytes` bytes and this `sha256`, and carry this `id`. The build reads its own file the same way and stops if any pack would be left out.

## Where items came from (`fmIDE-templates` 6, `fmIDE-workspace` 6, `fmIDE-functions` 2, `fmIDE-library-pack` 2)

A template version or function version added from a library pack remembers the pack in an optional `origin`:

```json
{ "name": "Balance Sheet", "family": "…", "version": 3, "versionId": "…", …,
  "origin": { "packId": "5d0e…", "packTitle": "Three statements starter", "author": "Ann Example", "licence": "CC-BY-4.0" } }
```

- `packId`, `packTitle`, `author`, `licence`: the pack's `id`, `title`, `author` and `licence`, as the pack said them. It is a record of what a file claims, not proof: anyone can write any author into a pack.
- **Reading** (`cleanItemOrigin` in `src/shared/library-pack.js`): the same rules as a pack's details — `packId` 8–64 letters, digits and dashes; `packTitle` and `author` required, one line, at most 120 characters; `licence` an accepted one (`"CC-BY-4.0"`). Any other field is dropped. An origin that fails any check is dropped whole; the template or function is still read, with no origin. It is only ever shown as plain text.
- **Where it is set:** only by opening a library pack. Each item added gets the `origin` it carries (it was shared before, in another pack), or else the pack's own. A version that is renumbered because its number is taken keeps it; a version already in your library is left as it was.
- **Where it travels:** it is kept in the autosave, documents, workspace exports, templates files, functions files and packs, and read back from all of them. A new version you save (Save as new version, Edit as new version, a new function version) has none: it is your work; the older versions keep theirs. Changing a name or description keeps it.
- **Never in a model:** a system's or module's `functions`, and a canvas's `template` link, never carry an origin (`system` and `module` did not change). A function copied from the library into a model loses it; a definition that reaches the library only inside someone's model arrives without one.
- **Shown:** the Templates window and the Functions manager show "From the library pack "…" by … · CC BY 4.0" for a version with an origin, and — when a family's versions came from different places — which came from where ("v1, v2 yours · v3 from "…" by …"). "Update this canvas" says where the chosen version came from.
- **The family rule** (docs/step8-community-library.md): when a pack adds a version to a family you have, the preview warns if any of your versions came from another author, or has no origin (your own work, or added before origins were recorded). Author names are compared ignoring capitals and extra spaces, and always with the **pack's** author, never with an author an item in the pack claims. Warned items start unticked.
- **Older files** (templates 5, workspace 5, functions 1, packs 1) have no origins; their upgrade steps change nothing. An older fmIDE asks before opening a newer file. ExcelExporter reads workspace 6 and ignores templates and the function library, so origins don't affect it.

## Operators (`system` 6, 8 and 9, `module` 4, 6 and 7, `fmIDE-workspace` 5, 9 and 10, `fmIDE-templates` 5, 8 and 9)

An operator node saves its symbol in `text`: `{ "id": "n3", "type": "operator", "x": 300, "y": 120, "text": "×", "socket": "" }`.

| `text` | Operator | Inputs |
|---|---|---|
| `+` `−` `×` `÷` `^` `%` | add, subtract, multiply, divide, power, modulo (like Excel's MOD) | two or more, left to right by position |
| `≤` `≥` `<` `>` | comparisons: 1 (true) or 0 (false); `a < b < c` means `a < b` and `b < c` | two or more, left to right |
| `abs` `min` `max` `ave` `iferror` | ABS (one input), MIN, MAX, AVERAGE, IFERROR (the first input, or when it fails the second, or 0) | left to right |
| `period` | the period being calculated, counted from 1 (system 6) | none |
| `if` | IF: *then* where *condition* isn't 0, otherwise *else*; only the input it takes is read (system 6) | named: `condition`, `then`, `else` |
| `=` `≠` | equal, not equal, like the comparisons (system 6) | two or more, left to right |
| `and` `or` `not` | AND, OR (any number of inputs), NOT (one): 1 or 0; an input that isn't 0 counts as true (system 6) | left to right |
| `round` `roundup` `rounddown` | Excel's ROUND, ROUNDUP, ROUNDDOWN to *digits* places (negative: tens, hundreds…) (system 6) | named: `value`, `digits` |
| `ln` `exp` `sqrt` `int` `trunc` | Excel's LN, EXP, SQRT, INT (down, towards minus infinity: −2.5 gives −3) and TRUNC (towards zero: −2.5 gives −2, no digits — `rounddown` has them); the log of 0 or less, the root of a negative and e to a power too large are errors (system 8) | exactly one |
| `choose` | Excel's CHOOSE: the choice its *index* picks — the index cut to a whole number, *choice 1* for 1, *choice 2* for 2…; an index below 1 or past the last choice is an error (Excel's #VALUE!); only the choice picked is read (system 9) | named: `index`, then `choice 1`, `choice 2`… (at most 254) |

- **Named inputs** (`if`, `round`, `roundup`, `rounddown`, `choose`): each arrow into one carries `toPort`, the input it feeds, counted from 0 in the order above (`condition` is 0, `then` 1, `else` 2; a `choose`'s `index` is 0 and *choice n* is n), as an arrow into a function node does. A `choose` has as many choices as its highest `toPort` (from 1 to 254; an arrow with a larger one is ignored); a choice in between with no arrow is an error only when it is picked. An input the operator reads with no arrow is an error ("?" in fmIDE, `#N/A` in Excel); IF reads only the branch it takes, so a branch not taken may be left unconnected.
- **Comparisons** treat two numbers as equal when they differ only in their last few binary digits, as Excel and LibreOffice do (`0.1 + 0.2 = 0.3` is true; before system 6 the comparisons were exact).
- **Rounding** works on the number's 15 significant digits, as Excel shows it: `round(2.675, 2)` is 2.68 although 2.675 is stored as slightly less; halves round away from zero.
- **The period number** in Excel is the formula's own sheet's "Period #" cell (row 3).
- **The timeline:** a rectangle fed through a period shift that needs a period outside the timeline (a corkscrew's opening balance in period 1) shows its own typed number, or 0. An `if` needs such a period when its condition does, or both of its branches do (a `choose`: its index, or every choice); a branch it may not take doesn't count, so `if(period = 1, Opening, previous Closing)` shows *Opening* in period 1. Inside a branch taken, such a read is an error.
- **An operator whose `text` isn't one of these** (only a hand-edited file has one) is an error: "?" in fmIDE and `#N/A` in Excel (before system 6, fmIDE passed its first input through).
- **Units:** `+ − min max ave abs iferror int trunc` keep a unit all their inputs share; `×` and `÷` combine them; `if` takes the unit *then* and *else* share, `choose` the unit every choice shares; `round`, `roundup`, `rounddown` keep *value*'s; the others (`ln`, `exp` and `sqrt` among them) give none.
- **INT and TRUNC** work on the number as it is stored, as Excel does: `int((0.1 + 0.7) × 10)` is 7, because the product is 7.999…; LibreOffice, which rounds first, gives 8.
- **Older and newer files:** older files (`system` 1–5, `module` 1–3, `fmIDE-workspace` 1–4, `fmIDE-templates` 1–4) have none of the phase E1 operators, older than `system` 8, `module` 6, `fmIDE-workspace` 9, `fmIDE-templates` 8 none of phase E2a's, and older than `system` 9, `module` 7, `fmIDE-workspace` 10, `fmIDE-templates` 9 no `choose`; the upgrade steps change nothing. An older app asks before opening a newer file; without that, it would calculate the new operators as ones it doesn't know.

## Functions (`system` 5, `module` 3, `fmIDE-workspace` 4, `fmIDE-templates` 4, `fmIDE-functions` 1)

A **function** is a formula written with the built-in operators, held in a file and used in a model like an operator, for example:

```
Margin(Revenue, Cost) = (Revenue - Cost) / Revenue
```

Functions are formulas, never code: the apps read them with their own parser (`parseFunctionText` in `src/shared/functions.js`) and never run text from a file.

### A definition

```json
{ "family": "0c6f…", "version": 2, "versionId": "a91e…",
  "text": "Profit(Revenue, Cost) = Margin(Revenue, Cost) * Revenue",
  "description": "What is left of revenue, in money.", "note": "Uses Margin v1",
  "calls": [ { "name": "Margin", "family": "7d2b…", "version": 1, "versionId": "5e40…" } ] }
```

- `family`, `version`, `versionId`: like templates (below). The family is a random id and never the name; versions are 1, 2, 3…; `versionId` is a random id for this one version. Ids are 8–64 letters, digits and dashes: a definition whose family or version isn't is left out when read, and a malformed `versionId` counts as unknown. A function is always referred to by its family and version, and its `versionId` when known — never by its name.
- `text`: the whole definition — the function's name, its inputs, and its formula (the syntax below). The name and inputs are read from it.
- `description` (at most 2,000 characters) and `note` (a change note, at most 500): plain text.
- `calls`: for each other function the formula calls, the name it is written with and the version it means. A call is followed through this list, never by name alone, so a function keeps calling the version it was written against.

### Where definitions are carried

- A **system** (v5) and a **module** (v3) carry, in `functions`, every definition their function nodes use, and every function those call. Files whose model uses no functions have no `functions` list.
- A **workspace** (v4) also carries the person's whole library in its own `functions`; its system carries the model's.
- An **`fmIDE-functions`** file (v2) is `{ "kind": "fmIDE-functions", "version": 2, "functions": [ … ] }`; since v2 a definition in it (and in a workspace's library) may carry `origin` (see "Where items came from").
- A template's model (a module or system inside a templates file, v4) carries its own, like any module or system.
- Opening a file adds to the library any definitions it doesn't have (the same family and `versionId`; without a `versionId`, the same family and text). A version whose number the library already uses for a different version is added under the family's next number, keeping its `versionId`, with a note saying so; calls in the library that name it by its `versionId` follow it to the new number. The model that carried it keeps its own copy under its own number.
- Content added to an open model (a module, a system added alongside, a template, pasted nodes) brings its definitions into the model's own list. A model holds one definition per family and number, so a different version under a number the model already uses is added under the family's next free number in the model, keeping its `versionId`, with a note; the nodes that came with it (and calls to it) follow the new number. The library then adds it by its own rule above.
- The calculation reads only the definitions the model's file carries, not the library: a model calculates the same wherever it is opened.

### A function node

```json
{ "id": "n7", "type": "function", "x": 300, "y": 120, "w": 150, "h": 80,
  "fn": { "family": "7d2b…", "version": 1, "versionId": "5e40…", "name": "Margin" } }
```

An arrow into it carries `toPort`, the input it feeds, counted from 0 in the order the definition lists its inputs (`Revenue` is 0 and `Cost` is 1 above). `fn.name` is only for display. The node's value is the formula with each input read from the arrow into its port.

- `fn.skipped` (optional, a version number): the person chose "Not now" for that version of the function in their library, so the app doesn't offer it again until a newer one exists. It changes nothing in the calculation. Apps that don't know it ignore it, so it needs no new format version (added by fmIDE in step 7 phase D2b; the files are still `system` 5 and `module` 3).

### Syntax

```
definition := name "(" [ name { "," name } ] ")" "=" formula
formula    := sum [ comparison sum ]            one comparison at most
sum        := product { ("+" | "-") product }
product    := power { ("*" | "/") power }
power      := unary { "^" unary }               from the left: 2^3^2 = 64
unary      := ("-" | "+") unary | item          -2^2 = 4, as in Excel
item       := number | input | call | "(" formula ")"
call       := name "(" [ formula { "," formula } ] ")"
comparison := "<" | "<=" | ">" | ">=" | "=" | "<>"
```

- **Names** (the function's and its inputs'): a letter (of any language) or `_`, then letters, digits, `_` and `.`; at most 64 characters; capitals don't matter (`revenue` is `Revenue`). Two inputs can't share a name, an input can't have the function's name, and neither can be the name of a built-in or kept-back function (below) — except that an input may be called `Period` (it came before `PERIOD()`; the input is read without brackets, the built-in with them).
- **Numbers**: `12`, `0.5`, `.5`, `1.5e3`. There are no negative numbers as such: `-3` is a minus applied to 3.
- **Signs**: `+ - * / ^` and `< <= > >= = <>` (in the formula, `=` compares, as in Excel). fmIDE's own signs `− × ÷ ≤ ≥ ≠` mean the same.
- **Precedence**, as in Excel: a leading minus first (`-2^2` is 4), then `^` (from the left), then `*` and `/`, then `+` and `-`, then a comparison. A comparison gives 1 (true) or 0 (false).
- **Built-in functions**, with Excel's numbers of inputs: `MIN(a, …)`, `MAX(a, …)`, `AVERAGE(a, …)` (at least one input), `ABS(a)`, `MOD(a, b)` (the result takes the divisor's sign, like Excel's MOD), `IFERROR(a, b)` (a, or b when a fails); since phase E1: `IF(c, a, b)` (a where c isn't 0, otherwise b; only the one taken is read), `AND(a, …)`, `OR(a, …)`, `NOT(a)`, `ROUND(x, d)`, `ROUNDUP(x, d)`, `ROUNDDOWN(x, d)` and `PERIOD()` (the period number, from 1); since phase E2a: `LN(x)`, `EXP(x)`, `SQRT(x)`, `INT(x)` and `TRUNC(x)` (one input each); since phase E2b `CHOOSE(i, a, …)` (an index and 1 to 254 choices; only the choice picked is read), as the operators above.
- **Calls** to other functions: `Margin(Revenue, Cost)`, with exactly as many inputs as that function has. A function can't call itself.
- **Not accepted** (each with its own message): a chain of comparisons (`a < b < c`, `a = b = c`), `%`, `&`, text in quotes, `;`, and these Excel names, kept back for later: `IFS XOR SUM PRODUCT LOG LOG10 POWER SIGN COUNT LET LAMBDA INDEX NA TRUE FALSE PI CEILING FLOOR MEDIAN SUMPRODUCT`. (`=`, `<>`, `IF`, `AND`, `OR`, `NOT`, `ROUND`, `ROUNDUP` and `ROUNDDOWN` were refused before phase E1, `LN`, `EXP`, `SQRT`, `INT` and `TRUNC` before phase E2a, and `CHOOSE` before phase E2b — they were kept back, so no function or input can have had one of those names; a function named `Period` can't be read since E1.)
- **Limits**: a definition of at most 4,000 characters, 32 inputs, 64 levels of brackets and signs, calls nested at most 16 functions deep, and at most 64 different functions called from one.
- A parse error gives a message and the place in the text where it was found.

### Calculating

- An input is read only when the formula needs it, so `IFERROR(x, 0)` catches a failing input, as Excel does, and an input the formula doesn't read may be left unconnected.
- A result that isn't a finite number (a divide by zero, `(-4)^0.5`, a result too large) is an error, as in Excel (`#DIV/0!`, `#NUM!`).
- **Errors** of a function node: the definition isn't in the file, or has another `versionId` (`function-missing`, also when a function it calls is missing); its text can't be read (`function-unreadable`); functions call each other in a loop (`function-cycle`, only possible in a hand-edited file); calls nested more than 16 deep (`function-too-deep`); a call with the wrong number of inputs (`function-arguments`); an input the formula reads isn't connected (`function-input-unwired`); an input fails (`missing-input`).
- **Units** are worked out from the formula with the operators' rules, using the units of what feeds each input. A number in the formula has no unit of its own: it counts as a plain number for `*` and `/` (`Revenue * 1.1` keeps Revenue's unit) and is left out where the units must match (`Revenue + 100` keeps it too). `^`, `MOD` and comparisons give no unit.
- A rectangle fed by a function whose formula must read an input that needs a period outside the timeline (a corkscrew's opening balance in period 1) shows its own typed number, or 0, as with an operator. Only what the formula must read counts: `IFERROR` needs such a period only when both of its inputs do, `IF` when its condition does or both of its branches do, and an input it doesn't read never counts (before phase E1 any input counted, and ExcelExporter could write the typed number where fmIDE showed what `IFERROR` caught).
- **In Excel**, ExcelExporter writes a call out in full inside each formula that reads it (no `LAMBDA` or named function): the formula with each input replaced by the cell its arrow reads, the built-in functions as Excel's own, Excel's order of operations, and a comparison as 1 or 0. A call that can't be calculated, or an input the formula reads with no arrow, is `#N/A`; so is a formula a call would make longer or more deeply nested than Excel allows.

### Older and newer files

Older files (`system` 1–4, `module` 1–2, `fmIDE-workspace` 1–3, `fmIDE-templates` 1–3) have no functions; the upgrade steps change nothing. An older app asks before opening a newer file; without that, it would calculate a function node as an operator it doesn't know.

## Plugs (`system` 3, `module` 2)

A value rectangle can carry several plug names: `"plugs": ["to Income Tax expense", "to CF Income Tax paid"]`. Each name feeds the rectangle into every operator whose `socket` has that name (names match regardless of capitals), on any canvas; an operator still has one `socket`. The connections this makes are saved too (arrows and aliases marked `"auto": true`), but only as fmIDE's drawing of them: when reading a model, both apps work the connections out again from the plug and socket names (`plugLinks` in `src/shared/ir.js`) and set the saved ones aside, so a file whose saved connections are out of date or missing still calculates as fmIDE shows it. Keep writing them: older copies of ExcelExporter read only those. (An alias drawn this way sits left of its socket, 200 px across and stacked 74 px down per plug from another canvas; that place sets the order its operator reads it in.)

Older files (`system` 1–2, `module` 1) held one name, `"plug": "Revenue"` (blank for none). Reading one turns it into `"plugs": ["Revenue"]` (or `[]`) and removes `plug` — the upgrade step `SHARED_FILE_MIGRATIONS.system[2]` and fmIDE's `FILE_MIGRATIONS.module[1]`, both using `upgradeNodePlugs()` in `src/shared/file-formats.js`. That covers every way a model arrives: Load System / Load Module, Open… and Open Recent, Import Workspace, templates (each template's model is upgraded as it is read) and the autosave. An older fmIDE opening a newer file asks first ("saved by a newer version"), so it never drops extra plugs without saying so.

## Recipes (`fmIDE-templates` 3, `fmIDE-workspace` 3)

A **recipe** is a template (with a family, version and note like any other) whose `kind` is `"recipe"`. It lists canvas templates (and other recipes) to add together:

```json
{ "name": "Three Statements", "kind": "recipe", "family": "…", "version": 1, "note": "", "versionId": "…",
  "data": { "kind": "recipe", "parts": [
    { "family": "…income…", "version": "latest", "name": "Income Statement" },
    { "family": "…balance…", "version": 2, "versionId": "…", "name": "Balance Sheet" } ] } }
```

- Each part is a canvas template family or another recipe's family, either `"latest"` (whatever the newest version is when the recipe is built) or a pinned version number. A pinned part records the `versionId` it was made with. `name` is only for display, when the family isn't in the library.
- **A recipe inside a recipe** is built in its place: its own parts, in order, at most 8 recipes deep. A recipe that contains itself, through any number of others, is a loop: that part is skipped with a warning (fmIDE doesn't save one). Skipping (`skip`, "already here") counts the canvases built, in order. No version changed: the parts look as before, and an older fmIDE reads a recipe part as a part it can't build ("not a canvas template") and builds the rest.
- **Building** adds one canvas per part, in order, each linked to its template version (see below). Plugs and sockets then connect the canvases by name. The build warns when a pinned version in the library isn't the one the recipe recorded (it builds with the library's), skips a part whose family or pinned version isn't in the library (with a warning), and lists sockets nothing feeds. Nothing is refused unless no part at all can be built.
- **Reading:** at most 50 parts. A part whose `family` isn't 8–64 letters, digits and dashes, or whose `version` isn't `"latest"` or a whole number of 1 or more, is dropped; a recipe with no parts left is skipped. Names are text of at most 200 characters.
- Older files (`fmIDE-templates` 1–2, `fmIDE-workspace` 1–2) have no recipes; the upgrade steps change nothing. An older fmIDE asks before opening a version 3 file; without that, it would read a recipe as a broken canvas template. ExcelExporter ignores templates.

### A recipe's links (`fmIDE-templates` 11, `fmIDE-workspace` 15, `fmIDE-library-pack` 5)

A recipe may carry `links`: each feeds an input rectangle of one part from a rectangle of another, though neither template knows the other (`cleanRecipeLinks` in `src/shared/fmide-files.js`):

```json
"data": { "kind": "recipe", "parts": [ … ],
  "links": [ { "to":   { "family": "…receivable…", "rectangle": "Sales" },
               "from": { "family": "…revenue…",    "rectangle": "Total revenue" } } ] }
```

- Each end is a canvas template family (one of the recipe's parts, or of a recipe inside it) and a rectangle **name** (matched trimmed, capitals ignored). `to` must be an input rectangle in the version built.
- **Reading:** at most 100 links; an end whose `family` isn't 8–64 letters, digits and dashes, or whose `rectangle` isn't text (cut to 200 characters, empty after trimming), drops the link; so does a rectangle fed by an earlier link, or one fed from itself. Names are shown as plain text only.
- **Building** draws each link between the canvases of that build only — each family's first canvas there, built or already here and skipped — as an ordinary alias of the source rectangle beside the input, with an arrow into it (an arrow alone when both are on one canvas). Both carry `"recipeLink": true`. A link whose part isn't built, whose rectangle isn't found (or is found twice), or whose input is already fed, is a warning and isn't drawn.
- **In a model** (no version change: `system` 9, `module` 7): an alias or arrow with `recipeLink` is an ordinary alias or arrow to every reader — the calculation, ExcelExporter, fmGraph, fmShowcase and any older fmIDE. fmIDE leaves it out of the plug sync (it isn't `auto`), out of a canvas's "changes of its own", and out of a canvas template saved from the canvas; updating the canvas from its template draws it again from the same source canvas and rectangle, or reports it (`lostLinks`) when that rectangle is gone or no longer an input — a link from an updated canvas whose rectangle is gone is removed.
- Older files (`fmIDE-templates` 1–10, `fmIDE-workspace` 1–14, `fmIDE-library-pack` 1–4) have no links; the upgrade steps change nothing. An older fmIDE asks before opening a newer file; without that, it would drop the links silently.

## Canvases linked to a template (`system` 4)

A canvas made from a canvas template remembers it:

```json
{ "id": "c3", "name": "Sales", "nodes": [], "edges": [],
  "template": { "family": "3f2a9c1e-…", "version": 2, "versionId": "9b1c…", "name": "Sales", "skipped": 3 } }
```

- `family`, `version` and `versionId` identify the template version the canvas came from (see below). `name` is only for display, when the family isn't in the library. `skipped` (optional) is a newer version the person chose "Not now" for.
- A link is set by **Add to new canvas**, by **Add to current canvas** on an empty canvas, and by saving the canvas as a template (or as a new version). Adding a template into a canvas that has other content removes the link. **Unlink Canvas from Template** removes it too.
- Links are saved in systems, and so in workspaces, `.fmide` documents and the autosave. Module files never carry one. **Add System** keeps the links of the canvases it adds as new canvases; a canvas merged into an existing one gets none.
- **Reading:** a link whose `family` or `versionId` isn't 8–64 letters, digits and dashes, or whose `version` isn't a whole number of 1 or more, is dropped (a bad `versionId` alone becomes "unknown"). A link counts as coming from a library version only when the family *and* `versionId` match, never by number alone.
- **Update this canvas** replaces the canvas's content with another version of its template. The canvas keeps its id and name. Rectangles whose names match between the canvas and that version keep their ids, so aliases elsewhere keep working. Each input rectangle keeps the value typed on the canvas: the value line, `periodValues`, `periodValuesRange` and `literalPeriods`.
- Older systems (`system` 1–3) have no links. The upgrade step `SHARED_FILE_MIGRATIONS.system[3]` changes nothing. ExcelExporter ignores links, so its workbooks are unchanged.

## Template families and versions (`fmIDE-templates` 2, `fmIDE-workspace` 2)

Each saved template is one **version** of a template **family**. A templates file (and a workspace's `templates` list) holds one entry per version:

```json
{ "name": "Income Statement", "description": "", "group": "Statements", "kind": "module",
  "family": "3f2a9c1e-7b4d-4e0a-9c3b-5d8e1f2a6b7c", "version": 3, "note": "Tax split out",
  "versionId": "9b1c…", "data": { "kind": "module", "version": 2, "nodes": [], "edges": [] } }
```

- `family` — a random id (UUID v4 form), the same for every version of the template. It is random so that templates from different people never clash; the name is only a label.
- `version` — 1, 2, 3… within the family. A new version is made only by **Save as new version** (or by choosing it when saving under a name already used). Saving under a new name starts a new family.
- `note` — a short change note (at most 200 characters, plain text).
- `versionId` — a random id for this one version. Version numbers are counted in each person's library, so two libraries can each have a different "version 3" of the same family. `versionId` tells them apart.
- `name`, `group`, `description` and `kind` belong to the family: every version carries the same ones. A family is always one kind. A workspace entry also has `id`, fmIDE's local id for the entry (reassigned when read; never refer to it from elsewhere).

**Reading.** A malformed `family` or `versionId` (anything but 8–64 letters, digits and dashes) gets a new random one. A `version` that isn't a whole number of 1 or more becomes 1. Two entries with the same family and version get separate numbers. When templates are imported (Open…, Import Workspace, Import Templates):
- a version the library already has (same family, the same content under the same number or the same `versionId`) is skipped;
- a version whose number is free in that family is added under its number;
- a version whose number is already taken by different content is added after the file's other versions, under the family's next number, with the note "Imported — was vN in the file: …";
- a family the library doesn't have is added, unless the library already holds the same template (same name, kind and content). An older file read twice gets new random families each time, so this rule is what keeps its templates from being added twice.

**Referring to a template** (`insertTemplate`, macros): `Name` (the latest version), `Name@latest`, `Name@3`, or the same with the family id in place of the name. If two families share a name, only the family id works. Anything lasting should store the family id and the version (or `versionId`), not the name.

**Older files** (`fmIDE-templates` 1, `fmIDE-workspace` 1) had no families. Reading one makes each template a family of its own, version 1, with an empty note and new random ids: the upgrade steps `FILE_MIGRATIONS['fmIDE-templates'][1]` (fmIDE) and `SHARED_FILE_MIGRATIONS['fmIDE-workspace'][1]`, both using `upgradeTemplateEntries()` in `src/shared/file-formats.js`. ExcelExporter reads workspace version 2 and ignores templates. An older fmIDE asks before opening a version 2 file.

## Changing a format

1. Raise the version for that kind: for `system` and `fmIDE-workspace` (read by **both** apps) in `SHARED_FILE_VERSIONS` in `src/shared/file-formats.js`; for any other kind in its app's `FILE_FORMATS`.
2. Add the upgrade step `[kind][oldVersion]` — a function that upgrades a copy of an old file by exactly **one** version — to `SHARED_FILE_MIGRATIONS` (shared kinds) or the app's `FILE_MIGRATIONS` (its own kinds).
3. `npm run build`: both apps pick up a shared change.
4. Add an old-version sample to `tests/fixtures/formats/` and a test in `tests/6-formats-*.spec.js` so the upgrade stays covered.

## Rules for anything read from a file

Files may come from other people (the planned community library), so text from a file is always shown as plain text, never as HTML; numbers are forced to be numbers; colours are checked before use. Neither app ever runs text from a file as code. The helpers for this (`escapeXml`, `safeNum`, `safeColor`) live in `src/shared/escaping.js`.

---

This document is licensed under [Creative Commons Attribution 4.0 International](LICENSE-CC-BY-4.0.txt) (CC BY 4.0): anyone may use it — for example to build tools that read or write fmIDE files — with credit to fmIDE (Copyright 2026 Taro Yamaka). See [LICENSING.md](../LICENSING.md).

## The showcase gallery's list (`fmIDE-gallery` 2, phase V6 of `docs/viewer-brief.md`)

`gallery.json`, optional, in the folder of made viewers the site's `/gallery` is built from (`tools/build-gallery.js`):

```json
{ "kind": "fmIDE-gallery", "version": 2, "title": "Models for the course", "intro": "Three small models.",
  "sections": [ { "title": "Week 1", "viewers": ["loan", "shop-b"] } ] }
```

`title` at most 80 characters, `intro` 600 (lines kept), at most 50 sections of at most 1,000 viewers each, a section's `title` 80; each viewer named by its showcase's `id` (letters, digits and dashes), once. A viewer in the folder that no section names is listed after them, by title. Read by `cleanGalleryList` (`src/shared/showcase.js`): every problem in words — the build stops on any, and on a section naming a viewer the folder doesn't hold. Every text is shown escaped; ids are only compared.

**Version 2: the guide** (5 November 2026, the owner's request), optional: how the gallery's series connect, folded at the top of the page under its `title` (80; "How the series connect" when none). The build draws it — nothing in the file is markup:

```json
"guide": { "title": "How the series connect", "caption": "Solid green: …",
  "legend": { "sequence": "starts from the last state of", "related": "related" },
  "labels": [ { "row": 0, "text": "Foundations" } ],
  "boxes": [ { "id": "fd", "row": 1, "col": 0, "span": 1, "title": "1 Founding to\ndividend", "note": "year 1", "kind": "sequence" } ],
  "arrows": [ { "from": "fd", "to": "oc", "kind": "sequence", "label": "FD15's end\nopens year 2" } ],
  "table": { "head": ["Order", "Series"], "rows": [ ["1", "From founding to dividend"] ] } }
```

Boxes (at most 40) sit on a grid of 8 rows and 6 columns: `row`, `col` and `span` whole numbers that fit; `id` letters, digits and dashes, once; `title` one or two lines of 60; `note` one line (only under a one-line title); `kind` `plain`, `sequence` (a series that opens from another's last state, drawn in green) or `planned` (dashed). Arrows (80) join two boxes by id, `kind` `sequence` (solid green) or `related` (dashed), a `label` of up to two lines. `labels` (10) name a row. `caption` 400; `legend` the two kinds' words, 80 each. `table`: a heading row of up to 8 cells (80) and up to 40 rows, each cell 300, cut to the heading's width. A part that can't be drawn is left out and said. Version 1 reads as version 2 with no guide (an upgrade with nothing to change).
