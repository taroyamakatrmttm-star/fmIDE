# Tests

One command runs every check, locally and on GitHub (`.github/workflows/tests.yml`: on every pull request, and on `main` after a merge). On GitHub the suite runs in 4 parts at once, each on its own machine, and the check **test** goes green only when all 4 passed; every test runs on every change. `tools/test-parts.js` puts every test file into exactly one part, spread by how long each took (`tests/test-durations.json`); a new group counts as an average one. To run one part locally: `npx playwright test $(node tools/test-parts.js 2 4)`; to see the parts: `node tools/test-parts.js --show 4`. When the parts drift apart, refresh the times from a GitHub run's log: `node tools/test-parts.js --measure LOG`. Before a commit, `npm run test:changed` runs only the test files the change reaches (`tools/test-impact.js`, below); GitHub still runs the whole suite. The brief is [`SPEC.md`](SPEC.md). The apps themselves stay dependency-free: everything here is a dev dependency.

## Setup (once)

1. Install **Node.js LTS**, version 22.13 or later (Windows: `winget install OpenJS.NodeJS.LTS`, or the installer from nodejs.org). Node 22.12 prints a warning when the build loads the shared modules, which fails group 64.
2. In the repository folder:
   ```
   npm install
   npx playwright install chromium
   ```
   The second command downloads Playwright's own Chromium (about 150 MB). It doesn't touch your normal browser.
3. Optional: **LibreOffice** (with Calc), for the recalculation tests. Without it those tests are skipped with "skipped: LibreOffice not installed" and everything else still runs. On GitHub it is always installed and required. It is found on `PATH`, in `C:\Program Files\LibreOffice\program\`, or wherever `SOFFICE_PATH` points.

## Running

| Command | What it runs |
|---|---|
| `npm test` | everything |
| `npm run test:changed` | `npm run build:check`, then only the test files the change reaches (see "Which tests a change reaches" below) |
| `npm run test:excel` | Excel output: structure, LibreOffice values, layout (with tab names made unique, `fixtures/sheet-names/`), the Excel style (group 4), readable workbooks (group 103) |
| `npm run test:security` | the malicious-file checks, both apps |
| `npm run test:formats` | file formats, both apps |
| `npm run test:ui` | UI flows, both apps |
| `npm run test:snapshots` | formula/value snapshots only |
| `npm run test:web-app` | the installable web app (site build, service worker, offline, updates), Open ExcelExporter and ExcelExporter's "← Back to fmIDE" |
| `npm run test:agreement` | fmIDE's values against the recalculated workbooks (needs LibreOffice), function calls included |
| `npm run test:ir` | the shared IR: fmIDE's pinned values, errors and units; the IR alone in Node; the operator catalogue; the phase E1 operators in fmIDE through `window.fm` and on the canvas (drawing, dragging, the ribbon) |
| `npm run test:excel-ir` | ExcelExporter on the IR: pinned units, operator spellings, the "differs from fmIDE" panel, function calls written out in full, the Functions tab, Excel's formula limits, the phase E1 operators' formulas |
| `npm run test:functions` | function plugins: the parser, the samples in `fixtures/functions/`, files carrying their definitions |
| `npm run test:functions-fmide` | functions in fmIDE: the library, the Functions manager and editor, the `fmIDE-functions` file, function nodes on the canvas (insert, drawing, wiring, updating, copy and paste), undo, ribbon, macros |
| `npm run test:library-packs` | library packs (save, preview, open; packs from other people; where items came from and the family-rule warnings) and the size limits on every file opened, both apps |
| `npm run test:pack-checker` | the library's pack checker, `tools/check-pack.js` (mostly in Node; one check against fmIDE) |
| `npm run test:library-checker` | the library's rules: the checker's library mode (`--library`), pull requests, `--write-records`, `--records-on-merge`, the Markdown report, a version approved twice with different attachments (Node only) |
| `npm run test:library-catalogue` | the library's catalogue the build writes under `/library` (pages, downloads, `index.json`, escaping, its security policy) |
| `npm run test:library-browse` | browsing the library inside fmIDE (Browse Library…, its checks of the list and packs, offline, the single file, `window.fm`) |
| `npm run test:touch` | fmIDE by finger: real touch input on an emulated touchscreen (drag, arrows, resize, tabs, the curve editor, scrolling; press and hold, the node menu, the selection box, double-tap, larger touch areas; the viewport line, the ribbon's arrows, dialogs at tablet sizes, the on-screen keyboard) |
| `npm run test:placement` | where new nodes go (never on top of others) and the Macro Builder's "Run selected step" moving on |
| `npm run test:windows` | resizable windows (the size kept in your own settings, never taken from a file) and the Templates list as a tree |
| `npm run test:touch-excel` | ExcelExporter's Tree view by finger: the row menu by press and hold, choosing several rows, double-tap to rename; a tap on "← Back to fmIDE" |
| `npm run test:help` | Help (step 10): groups 31 to 35 — the panel, a sentence for every command, topics and their links, search, the Command Launcher, the ribbon's tips, the "?" on windows, Help in the touch menu, ExcelExporter's Help panel, every tutorial played through, practice mode, the welcome card, tablet size, no network, the site's help pages, the tutorial videos' scripts and recording, the panel's width (group 42) and What's new (group 43) |
| `npm run test:videos` | the tutorial videos' scripts and captions, and one real recording (To Excel, about 2 minutes) |
| `npm run test:course` | the video course (group 102): its episodes, joining, the cards, and one real film (about 2 minutes; needs ffmpeg, skipped without it) |
| `npm run test:video-links` | the video course linked from Help (group 104): the tables, every link backed by the manual, the links in fmIDE, ExcelExporter, fmGraph and on the help pages |
| `npm run test:ad` | the one-minute advert (group 101): its storyboard, and one real film (about 2 minutes; needs ffmpeg, skipped without it) |
| `npm run test:module-layouts` | ExcelExporter remembering each module's layout (step 11b) |
| `npm run test:template-attachments` | a template's Excel layout carried by fmIDE, packs and the checker (step 11c-1) |
| `npm run test:template-layouts` | ExcelExporter using a template's attached layout (step 11c-2) |
| `npm run test:block-layouts` | block instance tabs remembering their layout, and "Lay out the other instances like this" (step 11d) |
| `npm run test:add-many` | Add Many Rectangles…, `fm.createRects` and the Mod+Enter quick chain (step 12b) |
| `npm run test:equal-spacing` | a dragged node snapping to equal spacing, with gap markers (step 12a), and Distribute (the rule now in `src/shared/snap.js`) |
| `npm run test:help-width` | the Help panel's width: the reading view, dragging its edge, kept per app (step 10, H5a) |
| `npm run test:whats-new` | What's new in the Help panel: the updates' data, New marks and the dot, the list and an update's page, kept per app (step 10, H5b) |
| `npm run test:zoom` | zoom (step 13a): the wheel, keys, control and menu, Fit, dragging, arrows, the selection box and snapping when zoomed, each canvas's own zoom, never in files or macros; and the pinch (13b) |
| `npm run test:pinch` | pinch to zoom (step 13b): two real fingers zooming around the point between them, moving the canvas, the limits, settling at 100%, a drag cancelled by a second finger, one finger as before, each canvas's zoom, macros |
| `npm run test:excel-import` | importing an Excel model: the sample workbooks in `fixtures/excel-import/` are the ones `tools/make-import-samples.js` writes, `expected.json` describes them, and LibreOffice gives their saved values (group 78); the importer's modules in Node (group 79): reading the file, its variations and hostile files, the formula parser, the layout, building the model (every translated cell against Excel's saved value; running totals, sample 06), the check; the page (group 80): File → Import Excel model…, the confirm screen, Import, the report, Save for fmIDE, and the end-to-end test (the imported model's own workbook recalculated by LibreOffice, and fmIDE, give the original's saved values) |
| `npm run test:fmgraph-in-excel` | fmGraph's scenarios in ExcelExporter (group 77; and group 90, fmGraph's Free chart on the Dashboard, phase F3: the owner's balance sheet and cash flow drawn as stacked columns over hidden fillers, its helper rows and stacking agreeing with fmGraph's own figures at six slider positions, someone else's file read as fmGraph reads it, more than 255 series not carried, the layout kept; it also writes `tests/output/f3-free-chart-check.xlsx`, from ExcelExporter itself, for a check in Excel on Windows and the iPad): the boards arriving with the model or from a board file, ExcelExporter's own reader (versions, someone else's text, rectangles matched), Use fmGraph boards… turning the scenarios into Global Cases and row scenarios, the cut-offs, and LibreOffice agreeing with fmGraph for every case; and (B3b) a board's Tornado and Spider charts becoming sensitivity analyses, LibreOffice agreeing with fmGraph's own figures; and (B4) the sliders becoming the Dashboard tab, LibreOffice agreeing with fmGraph's own sliders (it also writes `tests/output/step19-b4-dashboard.xlsx` for a check in desktop Excel); and (B5) the board's bars and charts as Excel charts on the Dashboard, the waterfall's helper rows agreeing with fmGraph's own figures in LibreOffice (it also writes `tests/output/step19-b5-dashboard.xlsx`, sliders and charts, for a check in Excel on Windows and the iPad), and the end-to-end test from fmIDE |
| `npm run test:excel-from-fmide` | ExcelExporter reading fmIDE's model (group 59): the model arriving when opened from fmIDE, File → ↻ From fmIDE and Open ExcelExporter again, a template's Excel layout coming along, messages from other windows, a hostile name, a broken answer, opened on its own, fmIDE reloaded; and sending a module's layout back to its template (group 75): Layout → 📎 Attach to Template… and the tab's 📎 Attach, fmIDE asking, Cancel, a second attach, refusals (a tutorial, a template not in the library, not a layouts file), other windows not heard, a hostile name, opened on its own |
| `npm run test:shared-modules` | real modules (group 64, step 3c): each loads on its own (in Node, or a page), imports what it uses, and reaches the apps without its imports and exports; the build's rules |
| `npm run test:sensitivity` | ExcelExporter's Sensitivity (group 67, step 16; several analyses, step 19 B3a): the panel and its list of analyses, two analyses sharing an input, the moved inputs, the Sensitivity tab's Data Table, fmIDE's numbers written in, LibreOffice working the live table out, a block model, the Tornado and Spider charts, files and hostile names |
| `npm run test:viewer` | fmShowcase, the showcase viewer (groups 91 and 93 and the showcase file's group, `6-formats-showcase`; phases V1 and V2 of `docs/viewer-brief.md`): the bare app and a viewer made for one model (from disk, or its .html chosen in the bare app — for an iPhone or iPad — with other pages refused and a hostile one running nothing), drawn as fmIDE draws it (boxes, arrow ends, values), the card and how a value is worked out, pan, zoom, pinch, nothing editable, hostile files as text, a phone, the site's policy; the Board — every widget, the same figures as fmGraph's, sliders in range (one short row each, in a list that scrolls on its own, a finger's swipe moving none), the full screen with its sliders, scenarios, Play, A/B, Trace, the Logic view following, the state kept on the device, Help, the sample; the showcase reader in Node; making a viewer (group 94, phase V3): the packer that carries the viewer inside fmIDE, the made page's data blocks, the showcase from an author's choices, every app's closing script tags; Excel in the viewer (groups 95 and 96, phase V4): the patch in Node, crafted zips, ExcelExporter's workbook for a viewer and the layout put back, the patched workbook giving the viewer's numbers, ⬇ Excel in a made viewer, the owner's check files in tests/output/v4-check/; many at once (group 97, phase V5, in Node with a stand-in page: a recipe placed by name, auto, the report; and group 96: tools/make-viewers.js end to end with ExcelExporter driven for the workbooks); the gallery (group 98, phase V6, in Node with a stand-in page — and its search box, list and Grid / List switch with the script's hash in the page's policy; the site with a gallery in group 91, its search and Grid / List in the browser; the card, Both and a phone held sideways in group 93) |
| `npx playwright test tests/92-fmgraph-board-engine.spec.js` | fmGraph's board kept as it was (its page in snapshots, its commands and functions), and the board engine the viewer takes in: no editing name used, nothing run at load, the viewer taking exactly it (group 92, phase V2); the engine's numbers never `−0` |
| `npm run test:phone` | fmGraph on a phone (groups 68 and 69, step 17 P1a and P1b): which screens take the phone layout, the dock and the phone slider (no jump, finer by moving up, the notch and the tick, − and +, typing, double-tap, keys), boards by a swipe, a bar's quick look, ☰ and Full app; the mixer with several fingers at once, Show with the screen kept on, holding A, Share (pictures and the board file); hostile names; fmIDE on a phone (group 70, P2a): Inputs, the slider changing the model with undo, a number per period and All periods by %, Watch, the canvas to look at and a rectangle's card, Full app; group 71 (P2b): ⇪ Share the document, Save at phone size, Open fmGraph, the install note; ExcelExporter on a phone (group 72, P3): the one screen, Make the workbook through the share sheet, the file name, fmIDE's Make Excel |
| `npm run test:test-impact` | the map of which tests a change reaches (group 74): every file under `src/` and `tools/` known, every test file loading something, the tools reading only what the map says, conservative cases |
| `npm run test:test-parts` | the suite's parts for GitHub (group 66): every file in one part, balanced by time, never empty |
| `npm run test:modules-in-node` | the apps' pieces that are modules, alone in Node (group 65): ExcelExporter's Excel writer (with its form controls and stacked charts; one test opens a sample in LibreOffice and writes it to `tests/output/step19-b0-controls.xlsx` for desktop Excel), the shared snapping (`src/shared/snap.js`), the canvas's number formats (`src/shared/number-format.js`: a value rounding to zero never `-0.0`), fmIDE's expression parser |
| `npm run test:macro-references` | macros that keep working (group 63): Insert Template's saved result and the recorder using it, a template's unnamed nodes by place, skipExisting, ⚠ notes, the Macro Builder naming results, the messages that stop a macro, canvas ids on the tabs, Copy Reference |
| `npm run test:nested-recipes` | recipes within a recipe (group 62): building, the Templates window, skipping, loops, the recipe window, packs and the checker |
| `npm run test:simplify` | Simplify for inputs (group 100): the shared module in Node, each copy checked against the full model; fmIDE's window, the copy, its banner and the API |
| `npm run test:recipe-links` | a recipe's links (group 99): building, built twice, skipping, updating a canvas, warnings, the Templates window and editor, `fm.saveRecipe`, the formats, the pack checker |
| `npm run test:canvas-switching` | Next Canvas and Previous Canvas (group 61): Alt+Page Down / Up round the ends, one canvas, a text box keeping the keys, the ribbon and a customised one, a macro, the Command Launcher |
| `npm run test:messages` | long messages (group 60): fmIDE's messages scrolling with OK on the screen, ExcelExporter's list of differences (first three, Show all, ×), the file boxes on an iPad |
| `npm run test:excel-page` | ExcelExporter's page (group 46): the File and Layout menus (mouse, keyboard, finger), Settings, the welcome screen, dropping a file anywhere, Paste JSON, the tabs beside the rows, little text on the page |
| `npm run test:fmgraph` | fmGraph (groups 47–58, 73, 76, 82, 84, 85, 86, 88 and 89; 89: placing a Free chart's pieces on the grid — dragging, the guides, equal gaps, Align bottoms, Distribute, Tidy, the keys, a finger; 88: a GIF of the play, from the full screen and from one chart; 86: full screen for one or several bars and charts, with the sliders beside it; 85: the key leaving out rectangles at 0; 84: the Free chart, columns and waterfalls together, and board file 13; 82: Play between two scenarios; 76: the Tornado and Spider; 73: the fixed vertical scale; 58: the tutorials; 57: the scenario waterfall; 56: named scenarios; 55: Try in fmGraph from Browse Library; 54: templates' boards in fmGraph and Attach to template; 53: boards on templates, with fmIDE and the pack checker; 51: Trace and Biggest movers; 52: the A/B snapshot and gliding bars; 50: boards inside `.fmide` documents, sent between fmGraph and fmIDE; 48: columns and waterfall charts, their checks, building one with the mouse; 49: boards as tabs, arranging, colours, a slider's three looks, undo, the board file): its values against fmIDE's for every sample, sliders by mouse, keyboard and finger, the bars a slider reaches, the board remembered, hostile files, the model from fmIDE, the site, a large model, Help |
| `npm run test:gif` | the animated-GIF writer (group 87, `src/shared/gif.js`): frames written and read back by the test's own decoder and by Chromium's, the loop, delays, the changed rectangle, more than 255 colours, bad input, 70 frames of 720 × 400 |
| `npm run test:colour-grid` | the colour grid (group 83): every colour box in the three apps opens the shared grid of colours — its palette in Node, the keys, names, More…, and a pick reaching each app |
| `npm run test:manual` | the user manual (group 81): `docs/manual/` checked (every lesson's anchor, card and Help topics, every link and anchor; Windows line endings read as Unix ones) and built as the site's `/manual` pages (escaping, links, the security policy, every link on the site leading somewhere) |
| `npm run test:help-site` | the site's help pages the build writes under `/help` (pages, links, command names and tabs against fmIDE, escaping, their security policy) |
| `npx playwright test -g "Tree view"` | tests whose name matches |

After a failure, `npx playwright show-report` opens the report, with a trace for each failed test.

Every test runs offline. Each app is served from a fake origin (`http://local.test/`), every other request is blocked, and a test fails if an app tried to reach the network. The site's tests (groups 12, 25, 26, 34) serve a freshly built site from this machine and fail if a page reaches any other address.

## Snapshots

`tests/snapshots/` holds every sheet's formulas and values for each model in `fixtures/models/` (Inputs tab off and on), fmIDE's arrow markup, (`fmide-values--*`) what fmIDE shows for every node of every sample in `fixtures/models/`, `fixtures/agreement/` and `fixtures/ir/`: its value or error message in each period, and its unit, and (`excel-units--*`) the unit column ExcelExporter writes for each of those samples. A test fails on any difference and lists the changed cells, for example `Audit!E5: {"v":100} -> {"v":101}`.

If a change to the output is **deliberate**, regenerate them and commit the new files along with the change:

```
npm run test:update-snapshots
```

Review the snapshot diff before committing: it is the record of what the change did to every workbook.

## Which tests a change reaches

Locally, sessions run only the related groups (`CLAUDE.md`, "Checking a change"; the owner's decision, 12 October 2026) and leave the whole suite to GitHub; `npm run test:changed` is there to see what a change reaches, or to run it when wanted. `npm run test:changed` asks `tools/test-impact.js` which test files the change reaches, then runs `npm run build:check` and those files (or every test, when the change calls for it). The change is everything that differs from where the branch left `main` (`origin/main`, else `main`), committed or not, and new files Git doesn't ignore. To see the list and why each file is on it: `node tools/test-impact.js --why`; with other files: `--files A B …`; against another base: `--base REF` (with `--files`, `--head REF` reads `package.json` at REF, for measuring past changes).

The map is worked out, not matched by file names: which source files go into which app comes from the build itself (`appSources` in `tools/build.js`), a module reaches the modules that import it, and what each test file loads is read from it and the helpers it requires — the apps it opens (ExcelExporter and fmGraph wherever they are named; fmIDE only where a test can open it — its opener or helper, its page, `openApp` with its name, the other apps' Back to fmIDE — since nearly every test names fmIDE; a mention in a comment line never counts, 27 October 2026), the tools it runs (and the tools they require, and what those read), the `src/` files it loads, its fixture folders, the snapshots, the built site. Conservative: a change to `src/shared/`, `tools/build.js`, `tests/helpers/`, a file format's code or samples (`tests/fixtures/formats/`, the apps' `04-file-formats.js`, fmGraph's board files), `playwright.config.js`, `package.json` (unless the only change is to `test:` shortcuts — added, changed or taken out, other than `test:changed` and `test:update-snapshots`, each just `playwright test` and test files — which run the test files they name), `package-lock.json`, `.github/`, the library submodule, a deleted source file, or any file the map doesn't know runs every test. Group 0 (smoke) always runs. Documentation (`*.md`, `.claude/`) runs only smoke, unless a test reads it. The written part of the map (what runs everything, the site's files, what each tool reads, tools no test runs) is at the top of `tools/test-impact.js`; group 74 fails when a new file or folder under `src/` or `tools/` isn't known, when a test file loads nothing the map can see, or when a tool reads a file the map doesn't name.

## Timing the calculation

`npm run bench` (`tools/bench-calc.js`) times fmIDE's calculation (`fm.evaluate`) and ExcelExporter's Generate (the whole workbook, zipped, without the download; loading the file is timed too) on the biggest sample model and on a large generated model (about 1,900 nodes on 21 canvases, 24 periods; `BENCH_PERIODS=12 npm run bench` changes the periods). It is not a test: timings vary between machines, so compare runs made on the same one, before and after a change to the calculation or the formula writer.

## Layout

```
0-smoke.spec.js … 35-video-scripts.spec.js one file per group in SPEC.md (6 and 7 split per app)
helpers/apps.js       the offline fixture: serves the apps, blocks and counts other requests; BOARD_FILE_VERSION, the board file version fmGraph writes now
helpers/excel.js      load a model, toggle options, capture the workbook (window.__wb + real .xlsx bytes)
helpers/soffice.js    find LibreOffice, recalculate workbooks, read values
helpers/fmide.js      fmIDE file choosers, dialogs, downloads
helpers/storage.js    read the apps' IndexedDB, make its writes fail, hide the page
helpers/documents.js  fake file pickers (File System Access API) for fmIDE documents
helpers/touch.js      a finger: real touch input through the Chrome DevTools Protocol (group 30)
helpers/tutorial-actions.js  what a person does at each tutorial step (group 33, and the video recorder at its own pace)
helpers/site.js       builds the installable site and serves it from this machine (groups 12, 25, 26; without the
                      library/ submodule unless a test passes a library folder)
helpers/snapshot.js   JSON snapshots
fixtures/             sample files (do not edit; add new ones alongside)
snapshots/            generated; update only with the command above
```
