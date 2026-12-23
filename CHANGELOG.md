# Changelog

Notable changes before this repository existed (recorded from the development history). From here on, Git keeps the detail.

## The model's period names head the workbook's columns

- ExcelExporter heads each period column with the period names given in fmIDE (a model named 2026–2029 gets 2026–2029, where it got 2027–2030, counted from the start label), on every tab: the model's tabs, the Inputs tab, the Sensitivity tabs, the Dashboard's charts and the showcase viewer's workbook. A workbook brought in with Import Excel model… keeps its own headings when generated again.
- ⚙ Settings → Workbook → Column headings: The model's period names (the default) or Count from the start label (as before). A model still on fmIDE's Period 1, Period 2… keeps counting.
- Layout file (`fmIDE-excel-mapping`) version 13, `cfg.periodHeaders`: the 12 → 13 step gives the model's names to a layout still on the untouched start label (2027, Annual) and keeps counting for one with its own (the owner's choice, "Switch all").
- Workbooks change: models whose periods are named (P1, Y1…) now show those names in row 2 (14 test snapshots updated on purpose).

## Help links the video course (step 10, H4c)
- Help topics link the episodes of the fmIDE video course on YouTube that teach them: "Watch the video" under a topic's summary, a link per episode ("▶ A07 Your first model (opens YouTube)"), opened in a new tab. In fmIDE, ExcelExporter (its own links, in its own file) and fmGraph, and on the site's help pages; a tutorial links its video in its row in Help and on its first card. The showcase viewer has none.
- Only 11-character YouTube ids are kept (`src/help/videos.js`, `src/excel-exporter/help/excel-videos.js`); `node tools/video-links.js LOG` fills them in from the upload log, public episodes only. The apps never load anything from YouTube.
- Step 10 is done.
- Tests: group 104 (new: in place of the planned fingerprint, every link is checked to be one the manual backs). Branch `claude/h4c-video-links-95da23`.

## The library checker: one version approved twice
- A version shared again is compared with the copy its origin names, not only with the first approved copy: the library's CFWF v15 and Corkscrew v1, approved twice with different attachments, can be shared again from either pack. Two such approved copies are a warning in library mode, naming both packs.
- Tests: group 24 (new case). Branch `claude/checker-dup-version-3cde32`.

## Readable workbooks, and a system template's Excel layout
- ExcelExporter freezes the title, the period headings and the label columns on every model tab and the Inputs tab (Settings → Workbook → **Freeze headings and labels**, on by default), and makes column A as wide as the tab's longest line name, from 28 to 60 characters.
- The period headings (row 2, and a label row's repeated headings) are right-aligned, as the period numbers and the values under them, on model tabs and the Inputs tab.
- **Negatives in brackets** (Settings → Workbook, off by default) writes fmIDE's number formats and the fallback as `#,##0_);(#,##0)`.
- The Excel style's new **Shade** choice: **Values only** (the new default) puts a value row's fill, border and colour on its numbers, leaving the line name and UOM plain; **Whole row** keeps the old look, and an Excel style saved before is upgraded to it (Excel style file version 2).
- A rectangle row's own format (🎨 in the Tree view) now adds to its role's look: each part has a **Role's** box, and only the parts you change are the row's own (mapping file version 12, `style.layer`). Formats saved before still replace the role's look.
- fmIDE: a system template can carry a whole Excel layout (from Layout → Export Mapping, through 📎 Attach Excel layout…); Replace current model gives the model that layout. Templates file 12, workspace 17, library pack 6.
- Tests: group 103 (new); groups 4, 6, 7, 23 and 37 changed on purpose, and the version numbers in 14, 16, 20, 22, 50, 53, 67, 77, 90, 99 and 100. Branch `claude/excel-readable-layouts-579b0f`.

## The video course: sections B to H
- The rest of the course, 97 episodes in the same style: **B** every operator (an overview, then one per operator, each ending on the real Excel formula), **C** building bigger (canvases, aliases, blocks, plugs, building faster, zoom, the canvas look, units, a tablet and a phone), **D** reusing your work (templates, recipes, functions, library packs), **E** macros and scripting, **F** ExcelExporter and importing an Excel model, **G** fmGraph, **H** fmShowcase. 108 episodes, about 1 h 49 min; every lesson of the manual has one. From section B the canvas is filmed at 125 %.
- Tests: group 102 (now: every lesson and every operator has an episode; each operator episode's numbers); group 74 (the course's episode files in the map).

## The video course: section A (phase 1)
- `npm run record-course` films a course of short videos from the real apps, made like the advert: a hook, the title, the apps at a person's pace with big captions, a ring round what is pressed and the keys as keycaps, then "You just saw" and "Next". Section A, *Start here*, is 11 episodes of about a minute: the four apps, the ribbon and tips, the Command Launcher, Help, documents, your settings, the first model, periods and period shifts. The other sections follow, one phase each (`docs/course-brief.md`).
- Every episode has the same parts and settings, so `npm run record-course -- --join A01-A11` joins episodes into one longer film with chapters, without filming again.
- The advert's filming engine is now shared (`tools/film.js`, its pages `tools/film-pages.js`); the advert films as before.
- Tests: group 102 (new); group 101 ran unchanged. Branch `claude/peaceful-johnson-ep23vp`.

## A one-minute advert, filmed from the apps
- `npm run record-ad` (`tools/record-ad.js`) films a 60-second advert from the real apps, as the tutorial videos are filmed: fmIDE builds a small model while the pointer moves, ExcelExporter writes its workbook (shown as a card drawn from the workbook's own cells and formulas), fmGraph's sliders move the bars, the showcase viewer runs on a phone held sideways — between animated title cards. No voice: the words are on screen. Writes `videos/ad/fmIDE-ad.mp4` (1920 × 1080), `fmIDE-ad-vertical.mp4` (1080 × 1920), the captions as `.srt` and the storyboard; `--music FILE` adds a track. Needs ffmpeg. The apps are not changed.
- The storyboard — every segment, its length and its words — is data in `tools/ad-storyboard.js`; `docs/ad-video-brief.md` says how and why. `tools/record-tutorials.js` now also exports its pointer and its pace's `glide`, which the advert reuses.
- Tests: group 101 (new). Branch `claude/peaceful-johnson-ep23vp`.

## No negative zero on the canvas
- A value that rounds to zero in its number format showed a minus sign: −1 × 0 (which is −0), Negatize(0), or a tiny −0.00001 shown with one decimal read `-0.0`, where Excel shows `0.0`. Now every number format (Number, Percent `0.0%`, Currency) writes such a value as zero, with no minus sign; a real negative that still shows a digit (−0.06 shown as `-0.1`) keeps its sign. The canvas's number formats have no sections, so fmIDE has no separate zero section to show; an Excel code such as `#,##0.0;(#,##0.0)` is ExcelExporter's and Excel's own.
- In `formatByNumberFormat` (`src/shared/number-format.js`), so fmIDE's canvas and the showcase viewer's Logic view both follow it; fmGraph's numbers (the board engine's `fmtNum` / `fmtDiff`, which the viewer's Board uses too) and fmIDE's phone Inputs and Watch (`21b-phone.js`) no longer write `−0` for a value or a change that rounds to zero.
- Tests: group 65 (a new test), group 7-ui-fmide (a new test on the canvas), group 92 (a new test, the engine's numbers in Node). Branch `claude/no-negative-zero`.

## ExcelExporter: every tab name unique
- Excel's tab names are at most 31 characters and must all differ, capitals ignored. Two canvases whose names agreed in their first 31 characters, or a block canvas and its instance tab ("Depreciation Block - Straight line" and its vintage tab), were cut to the same name: Excel offered to repair the file and exceljs refused it. Now the first keeps its cut name and the later ones are shortened and numbered ("Depreciation Block - Straig (2)"), within 31 characters, never onto another tab's name.
- `uniqueSheetNames` and `freeSheetName` (`src/excel-exporter/formulas/core-translation.js`); `makeTabNamesUnique` (`04-file-formats.js`) runs at the end of every load and layout reconcile and again at the start of every build (`buildCtx`), so every formula, the Sensitivity and Dashboard tabs, the viewer's workbook and `window.fmExcel` use the final names; a tab renamed to another tab's name is numbered too. A numbered name is not remembered as a module tab's rename. Workbooks without a clash are unchanged (the snapshots stay the same).
- Tests: group 3 (a new test, `tests/fixtures/sheet-names/long-canvas-names.json`, Inputs tab off and on), group 65 (new checks in "sheet names, cells and row keys").

## The showcase gallery: how the series connect
- The site's `/gallery` can open with **a guide**, folded under its title above the viewers: a flowchart of how the gallery's series connect — solid green where a series opens from another's last state, dashed where they share ideas — its legend and caption, and a table of what each series is for and the order to learn them in (the owner's request, 5 November 2026).
- It comes from `gallery.json`, now **version 2** (`fmIDE-gallery`): an optional `guide` of boxes on a grid, arrows and a table, read by `cleanGalleryGuide` (`src/shared/showcase.js`) and drawn by `tools/build-gallery.js` as an inline SVG — every word escaped, every number from the grid, every colour from the page's own style sheet, so its policy is unchanged. Version 1 reads as before, with no guide. The gallery's guide is written by `gallery/makers/guide.js`; the same diagram and table for reading here: `docs/gallery-series.md`.
- Tests: group 98 (a new test for the guide; changed on purpose: the old-version sample now reads with `guide: null`, and the newer version flagged is 3); group 94 (changed on purpose: it waits for the page title to name the file opened — waiting for the canvases to change never ended for `sys-current.json`, whose canvases are the starter model's, so two tests had failed on `main` since 4 November). Whole suite run locally: 1,666 passed, 56 skipped (LibreOffice), the 2 of group 94 then fixed and the group run again, 28 passed. Branch `claude/gallery-guide`.

## The showcase gallery: search, and Grid or List
- The site's `/gallery` has a **Search** box at the top that filters as you type: every word typed must be in a viewer's title, description or section name, in any case; sections left empty are hidden, a count says "N of M", a plain line says when nothing matches, and Esc clears it.
- **Grid / List** beside it (two buttons, `aria-pressed`): Grid, the picture cards, stays the default; List shows a compact row per viewer — title, section, its description on one line (cut at a word), **Open** and **Download**. The choice is remembered in this browser (`localStorage`, `fmGallery.view`); with storage blocked the page still works.
- The gallery page now runs **one small script of its own** (`src/gallery/gallery.js`, put in the page by `tools/build-gallery.js`), allowed by its exact hash in the page's policy: `default-src 'none'; script-src 'sha256-…'; …` — still nothing loaded from or sent anywhere (no `connect-src`). The script reads the page's own text and escaped data attributes and only sets `hidden`, `aria-pressed` and `textContent`. Without it, the switch, the search box and the list stay hidden and the cards show as before. The viewers' policy is unchanged.
- Tests: group 98 (a new test for the list, search box and switch; changed on purpose: "its one script only" in place of "no script", the handler check setting quoted attribute values aside, and the policy now checked for the script's exact hash and no `connect-src`); group 91 (a new test in the browser: search, Grid / List kept after a reload, storage blocked, no policy refusal, without script; the existing gallery test's title now says "its own script"). Branch `claude/gallery-list-search`.

## fmGraph and fmShowcase: Play can move even with reduced motion
- When the device asks for reduced motion (Remote Desktop and thin clients often do), Play still starts still, but its strip now has **▶ Animate** beside ⇄ (`#btnPlayMotion`): Play plays again between the same ends, moving. **⇄ Still** in the same place goes back. The full screen's strip has the same button (`#showMotion`). Shown only with reduced motion; off until chosen.
- Kept in the browser: fmGraph's `fmgraph-play-motion`, the viewer's `viewer-play-motion` (`docs/architecture/storage.md`). Nothing in the board file.
- The board engine's `playMotionAnyway` and `setPlayMotion(on, quiet)` (`05m-play.js`); a new page-interface name, `rememberPlayMotion(on)`. `fmGraph.setPlayMotion(on)` / `playMotion()`, the same on `window.fmViewer`.
- Tests: group 82 (two new tests), group 93 (one new test), group 92 (changed on purpose: `rememberPlayMotion` in `PAGE_INTERFACE`; the `fmgraph-api.txt` snapshot gains `playMotion` and `setPlayMotion`, `fmgraph-every-widget.txt` and `-phone.txt` the hidden `#showMotion` and, with reduced motion, `#btnPlayMotion`). Branch `claude/play-motion-anyway`.

## Simplify for Inputs…: fmGraph's boards as they are now; sliders named by their rectangles
- Simplify for Inputs… (the window, Use the boards' sliders, its scenarios, and `fm.simplifyPlan` / `fm.simplifyForInputs` without inputs) takes the sliders from the document's fmGraph boards (`graphBoards`) only. Before, a document with a showcase used the showcase's boards — a copy taken when Make Showcase Viewer… last ran — so a model with 10 sliders on fmGraph's board offered the showcase's 2. Make Showcase Viewer…'s Simplify to the sliders still uses the showcase's boards.
- A row for a slider on a rectangle the picker doesn't list (a block's input rectangle) is named by the rectangle's own name, else the slider's, and only then `#id` (it showed "#n59185" for Draw down).
- Tests: group 100 (`tests/100-simplify-fmide.spec.js`, two new tests: a showcase whose boards differ from fmGraph's; a slider on a block's input rectangle). Branch `claude/simplify-graph-boards`.

## Simplify: the Excel layout kept, the inputs' reasons, Always Keep When Simplifying
- A simplified copy, and the workbook ExcelExporter makes for a simplified viewer, carry the document's Excel layout cut to what is left (`simplifyExcelLayout`): no tabs for canvases that went, no runs of empty rows — an empty row stays only beside a kept row, one at most — and every kept row's own look.
- Make Showcase Viewer…'s Show what goes… lists each input the boards move with why (a slider on a board, set by scenarios), each with a tick: unticked, its sliders and the scenarios setting it are left out (showcase 2's `simplify.off`). Simplify for Inputs… tries a scenario only when every input it sets is chosen.
- **Always Keep When Simplifying** (Model → Canvas, ⚓): a canvas always kept whole (workspace 16's `simplifyAlwaysKeep`); `fm.alwaysKeepWhenSimplifying`.
- Tests: group 100 (Node: the layout rule, the inputs and their reasons, canvases always kept; fmIDE: unticking an input, Always Keep, the workbook keeping the layout). Branch `claude/simplify-to-sliders-5cfd71`.

## Make Showcase Viewer…: Simplify to the sliders
- Phase 2 of `docs/simplify-brief.md`: **Simplify to the sliders** in Make Showcase Viewer… (with **Show what goes…** and Keep anyway): the viewer's model and the Excel workbook ExcelExporter makes for it hold only what the ticked boards' sliders move — each scenario tried too, the boards' bars and charts kept as fixed numbers unless 0 — checked against the full model; the boards and shown canvases cleaned to match. The document keeps its whole model. `fm.makeShowcaseViewer({ simplify })`.
- Format: **showcase 2** — `simplify: { on, keep }` (the 1 → 2 step changes nothing; fmShowcase reads v2 and leaves it alone).
- Help, What's new, lesson 8.5, `docs/file-formats.md`.
- Tests: group 100's `tests/100-simplify-viewer.spec.js` (new); `6-formats-showcase` (new test; changed on purpose: a v1 showcase is read as version 2, the newer sample is now `formats/showcase-newer-v3.json`); `6-formats-fmide` (changed on purpose: a kept showcase is version 2, a newer one 3). Branch `claude/simplify-to-sliders-5cfd71`.

## fmIDE: Simplify for inputs
- **File → Simplify for Inputs…** (the owner's idea of 1 November 2026, phase 1 of `docs/simplify-brief.md`): choose inputs and a range for each — or take the fmGraph boards' sliders — and get a copy holding only what they move, every other input staying at today's number. The shared calculation is run at every step of each input, at the corners and at 200 random combinations (`src/shared/simplify.js`, new, Apache); what never moves goes. Where something kept reads it, it stays as a fixed number in place; a fixed 0 is dropped from a + (or a − after its first input); a × by a fixed −1 feeding the second input of a two-input + or − is folded into it. Period shifts, errors and blocks in use stay; canvases left empty go; the rest are unlinked from their templates; positions and formats kept. The window lists what goes and why, with Keep anyway; the copy is checked against the full model, then opens as a new, unsaved document ("‹name› (simplified)") or is saved; the model it came from is never changed. A banner on the copy says what it was simplified for. `fm.simplifyPlan`, `fm.simplifyForInputs`, `fm.simplified`.
- Format: **workspace 16** (both apps): `simplified`, what a copy was made from and for (`cleanDocumentSimplified`); the 15 → 16 step changes nothing.
- Measured on the owner's model (528 items, 29 canvases): the lesson's two sliders keep 154 items on 14 canvases, 496 runs, 6.3 s with the check.
- Help (*Simplify a model for some inputs*), What's new, lesson 8.5, `docs/file-formats.md`.
- Tests: new group 100 (Node and fmIDE); changed on purpose for workspace 16: groups 6 (`6-formats-fmide`, `6-formats-excelexporter`), 14, 16, 20, 37, 50, 59, 80, 99; old sample `formats/ws-v15.json`. Branch `claude/simplify-to-sliders-5cfd71`.

## fmGraph: copy or move a slider, bar or chart to another board
- ⇄ on every bar's, chart's and slider's header (`sendButton`, `openSendMenu` in `05-render-edit.js`; hidden on a phone) opens Copy to (every board, this one too, the copy just after the original) and Move to (the others), each with New board. The copy is made through the widget's file form, as Duplicate board makes one (`copyWidgetTo` / `moveWidgetTo` in `04-board-edit.js`), so it keeps periods or following the shared period, width, scale or following the common scale, every chart setting and a slider's range, step and folding. A like slider (`settingKey`) already on the target, or a full board, is refused with a note; a slider copied to a board keeping its own positions keeps where it stands. The board shown stays shown. One undo step, a new board included. `fmGraph.copyTo(id, board)`, `moveTo(id, board)` (an index, a name or `'new'`). No board file change.
- Tests: group 49 three new tests; group 92's snapshots `fmgraph-every-widget.txt`, `fmgraph-every-widget-phone.txt` (⇄ on every header) and `fmgraph-api.txt` (`copyTo`, `moveTo`) updated on purpose. Branch `claude/fmgraph-copy-move-261200`.

## fmIDE: a recipe's links
- A recipe may link an input rectangle of one part to a rectangle of another, by template family and rectangle name, though neither template knows the other (Accounts Receivable · Sales ← Revenue · Total revenue): the recipe editor's Links list, the Templates window's list and check, `fm.saveRecipe`'s `links`. Building draws each as an ordinary alias and arrow marked `recipeLink`, between the canvases of that same build only (a recipe built twice gives two separate pairs); a link that can't be drawn is a warning. Updating a canvas draws its links again from the same source canvas (`lostLinks` when it can't). The calculation, ExcelExporter, fmGraph and fmShowcase are unchanged: they see an ordinary alias.
- Formats: templates file 11, workspace 15 (both apps), library pack 5 (the checker checks links); the system file is unchanged (9).
- Help (*Recipes*), What's new, lesson 3.4, `docs/file-formats.md`.
- Tests: new group 99; groups 6, 14, 15, 16, 20, 22, 23, 37, 50, 53 and `6-formats-excelexporter` changed on purpose (the new current versions; group 15: `updateCanvasFromTemplate` also returns `lostLinks`); old samples `formats/templates-v10.json`, `formats/ws-v14.json`, `library/pack-v4.json`. Branch `claude/recipe-links`.

## fmGraph and fmShowcase: sliders beside the full screen; a slider at its minimum
- **🎚 Sliders** in the full screen's strip (`#showSlidersBtn`, `#showSliders`) shows the board's sliders beside what is shown, one short row each: on the right when the view is wider than tall, at its foot when taller (`data-shape`); a slider reaching none of those shown is dimmed (`.unreached`). Moving one moves the board's own (the same slider) and redraws at once; Play moves the rows. Kept on the device (`fmgraph-show-sliders`, `viewer-show-sliders`); until chosen, on for a phone and off elsewhere. On a phone fmGraph's dock and mixer are those sliders: off hides them. On a narrow screen the button shows 🎚 alone.
- **The full screen is now part of the board engine** (`src/fmgraph/js/05gs-show.js`, moved from `05h-phone-show.js`; `wireShow()` called by each page; new page-interface names `renderPlayRow`, `help`, `showStripExtras`, `showSliderRow`, `rememberShowSliders`, `showEscapeBlocked`), so **fmShowcase has a full screen too**: ⛶ on each bar and chart, the chips, ▶ Play, 🎚 Sliders, ? and ×; read-only as before. Its styles moved to `board.css`. The viewer's showcase title is now `#showcaseTitle` (`#showTitle` is the full screen's).
- **A slider's third look, Minimum**, in fmGraph: its button steps Open ▾ → Folded ▸ → Minimum ▪; Collapse all / Expand all became **All: Open · Folded · Minimum** (`#sliderLooks`). Minimum is one short row (name, track, number, its handle and its button), the viewer's row now shared as `createSliderLine` / `keepThroughSwipe` in `src/shared/phone.js` and `.ps-line` in `phone.css` (the viewer's rows unchanged). Saved as `folded: "min"`: **board file 14** (the 13 → 14 step changes nothing); ExcelExporter reads board files up to 14. `fmGraph.setSliderLook(id | 'all', look)`, `sliderLook(id)`.
- Tests: group 49 (the three looks, the version 13 sample), 86 (four new), 93 (one new); changed on purpose: group 49's folding test and its column test, group 77's newer-version check (now 15), group 92's engine list, page interface and snapshots (`fmgraph-every-widget*.txt`, `fmgraph-api.txt`; `setFolded` out of `fmgraph-functions.txt`, renamed `setSliderLook`), groups 91, 94 and 96 (`#showcaseTitle`). Branch `claude/slider-fullscreen-min-0c2e3f`.

## fmGraph and fmShowcase: sliders in their rectangle's colour
- A slider's grip and filled bar take its rectangle's colour (`--slider-accent`, set on each slider card, dock card, fader and viewer row from `sliderAccent(shownColour(key))` in the board engine's `04e-colours.js`), on the desktop (`accent-color`), the phone's dock and faders and the viewer's rows (the shared slider's `--ps-accent`). A colour with less than 3:1 contrast against white is darkened on the slider only, keeping its hue; the stripe and colour box keep the exact colour. No change to `src/shared/` or the board file.
- Tests: groups 49, 68 and 93 one new test each; group 92's snapshots `fmgraph-every-widget.txt` and `fmgraph-every-widget-phone.txt` updated on purpose (the new style property). Branch `claude/slider-colours`.

## ExcelExporter: a document's Excel layout comes first; saved only when changed
- Fixed (the owner's report of 1 November 2026): a `.fmide` carrying an Excel layout, a simplified copy's for example, opened with a plain default when this browser remembered one for the same model (left by opening the bare system file earlier). The document's `excelLayout` now wins over the remembered one and becomes it (`loadModel`, `04-file-formats.js`); a different remembered one is kept aside under `fmide-excelprev-<signature>`, never deleted, the load message says so, and **Layout → Use This Browser's Layout…** (`#btnUseKeptLayout`, shown while one differs) brings it back, sending it to fmIDE's document. A bare system file still uses the remembered one.
- Fixed: hiding the page (and ← Back to fmIDE, and reloading for an update) wrote the layout whether or not anything had changed, so a Reset Mapping to Defaults… or a model only opened was saved anyway. Now only while a change is unsaved (`mappingUnsaved`, `writeMappingIfUnsaved`); a change made just before hiding is still written again.
- No file format change. Help (*What is remembered, and which layout wins*, *ExcelExporter opened from fmIDE*), What's new, lesson 5.9, `docs/architecture/storage.md`.
- Tests: group 7 three new tests; group 59 one test changed on purpose (the document's layout now wins over the browser's) and one assertion added. Branch `claude/excel-document-layout`.

## ExcelExporter: a canvas added after the layout was saved gets its own tab
- Fixed: a model loaded with a layout saved before one of its canvases existed (kept in the browser, a document's `excelLayout`, or Import Mapping) gave that canvas no tab, and its rows went to the first tab, usually the Inputs tab. `reconcileMapping` now gives such a canvas its tab `tab_<canvas id>` at the end (its name made unique), sorted as a new layout is, a module's tab laid out from its remembered or template layout (`layOutNewCanvasTabs`, `applyModuleLayoutFor`); its rows an earlier load left on the Inputs tab move there. Deleted canvases' tabs unchanged. No file format change. Help (*What is remembered*), What's new, lesson 5.9.
- Tests: group 7 two new tests, group 36 one new test. Branch `claude/excel-new-canvas-tabs`.

## fmShowcase: Select all and Unselect all for the canvases
- Make Showcase Viewer…'s **Canvases the visitor sees** has **Select all** and **Unselect all** (`.sm-canvas-all`, `.sm-canvas-none`; shown with two canvases or more), Opens on following. Help, What's new, lesson 8.1.
- Tests: group 94 one new test. Branch `claude/showcase-canvases-select-all`.

## fmShowcase: Choose for me for any model
- An fmGraph board with nothing on it (fmGraph's first board, never filled) counts as no board: Make Showcase Viewer… doesn't list it and offers Choose for me, whose board takes its place (its scenarios kept); a model with boards that show something gets Choose for me too, adding *Chosen for me* (or *Chosen for me 2*…) beside them, ticked. `fm.showcaseChooseForMe()` returns the board's `name` and no longer refuses a model with boards. `npm run make-viewers --auto` chooses for a document whose boards, or whose showcase's boards, are all empty (they gave an empty board before).
- Tests: group 94 two new tests, its Choose for me tests changed on purpose (choosing twice adds *Chosen for me 2*; the API returns `name`); group 97 one new test; group 50 changed on purpose (the no-boards line's words, a board made in fmGraph given a bar to be offered). Branch `claude/choose-for-me-empty-boards`.

## fmShowcase: the gallery and finishing (phase V6)
- The site's `/gallery` (`tools/build-gallery.js`), from a folder of made viewers (`--gallery DIR`, else `gallery/`): a plain page with no script, a card per viewer in `gallery.json`'s sections (kind `fmIDE-gallery` 1), each viewer at `/gallery/v/<id>` rebuilt with today's viewer page from its data blocks; two policies on paths that never overlap. `npm run make-viewers` gains `--pictures` and `--gallery`.
- The viewer's page connects to nothing (`connect-src 'none'`, `/fmViewer.html` and the gallery's viewers).
- The viewer: a bar's title opens its card (Show in Logic); **Both**, the Board and the Logic side by side from 1180 pixels wide (kept on the device, `viewer-layout`); a phone held sideways shows the bars and sliders side by side; a gallery viewer has ← Gallery and ⇪ Share link.
- Fixed (from V5): the batch's boards are board file 9 with no bar keeping its own periods, so a recipe's `periods` are what the bars show.
- What's new *A gallery of showcase viewers on the website*; the manual's lesson 8.4; Help in both apps.
- Tests: new group 98 (Node, a stand-in page); group 91 the site with a gallery (and the viewer's `connect-src 'none'`); group 93 the card, Both, sideways; group 96 `--pictures --gallery`. Branch `claude/viewer-v6`.

## fmShowcase: many viewers at once (phase V5)
- `npm run make-viewers -- --out DIR [--recipe R] [--auto] [--no-excel] [--excel-style S] [--write-recipe F] MODELS…` (`tools/make-viewers.js`, its own work in `tools/viewer-batch.js`): a viewer per model, the same page Make Showcase Viewer… writes, with its Excel workbook made by ExcelExporter in a browser without a window (`window.fmExcel.viewerWorkbook`, which gains `style` and `base64`); `report.json` (kind `fmIDE-viewer-report` 1) and `report.txt`. Each model shows the recipe's choices (rectangles and canvases by name), else its document's showcase, else its fmGraph boards, else `auto`, else the logic only. Measured: a small model's viewer 572 KB; 100 models with Excel in 58 s, 55 MB.
- The recipe form gains `canvases` by name, `play`, `periods` and `excel.file` with `{model}` (still `fmIDE-showcase` version 1). `src/shared/showcase-boards.js` (new, Apache): the template form placed by name (fmGraph's boards from templates use it now, unchanged in behaviour), `auto`. `madeViewerBlocks` reads a made viewer's blocks in Node.
- fmIDE: Make Showcase Viewer…'s **Choose for me** and `fm.showcaseChooseForMe()`; What's new *Showcase viewers for many models at once*; the manual's lesson 8.3.
- Fixed (from V4): ⬇ Excel stayed on when Play was started from `fmViewer.play` or a key, until the next click.
- Tests: new group 97 (Node, a stand-in page); group 96 the command end to end; group 94 Choose for me; group 91's hostile made viewer counts 4 scripts (V4's `excel` block; changed on purpose). Branch `claude/viewer-v5`.

## fmShowcase: Excel in the viewer (phase V4)
- **Make Showcase Viewer…** has **Include an Excel workbook** (ticked when the model has boards) and a Workbook name. Make viewer opens ExcelExporter in its window for a moment: it makes the workbook from the viewer's boards as Use fmGraph boards… would (every scenario a Global Case, every slider on the Dashboard, the first board's charts, Tornado and Spider), on a copy of the person's layout, never saved or sent back, and answers with the workbook and its cell map. fmIDE packs it into the viewer's new `excel` block. If ExcelExporter can't make it, fmIDE asks whether to make the viewer without it. Off in an iPhone's or iPad's home-screen app. `fm.makeShowcaseViewer({ excel })`.
- The made viewer's **⬇ Excel**, with a line saying what the file will hold: a scenario shown exactly is written as its Global Case; anything else as Base with the moved sliders typed into the Dashboard (Use TRUE for a set slider); what the workbook can't hold is named. The share sheet on an iPhone or iPad. Off while Play runs. `fmViewer.excelPlan`, `excelBytes`, `excelNotes`; Help topic *Download the model in Excel*.
- `src/shared/xlsx-patch.js` (new, Apache, written fresh): reads a workbook's zip with limits, writes only a number or TRUE / FALSE into named cells, packs it again. `src/shared/showcase.js`: the `fmIDE-viewer-workbook` block and its cell map, `excelPatchPlan`, `showcaseDownloadName`; `fillViewerPage` fills a third block. ExcelExporter: `09l-viewer-workbook.js`, the message `fmIDE:viewer-workbook` and `window.fmExcel.viewerWorkbook`; `useGraphScenarios` split into `applyGraphCopy` (no change in behaviour).
- What's new *Showcase viewers carry Excel*; the manual's lesson 8.2.
- Tests: new groups 95 (the patch in Node) and 96 (Excel in the viewer, with the owner's check files in `tests/output/v4-check/`); group 94 counts four data blocks in a made viewer (changed on purpose). Branch `claude/viewer-v4`.
## fmShowcase: a viewer opened on an iPhone or iPad, and shorter sliders
- On an iPhone or iPad a viewer saved in Files opens only in a preview, which runs no script. fmShowcase's **Open… / Choose** now also takes a made viewer's `.html`: only its data blocks (`showcase`, `model`, and V4's `excel` when there is one) are read, as text, from an inert copy of the page (`DOMParser`; nothing in it runs or is fetched), through the same size and depth checks as any file, and it opens exactly as it does from disk. A page that isn't a made viewer, or the bare viewer, is refused in plain words. In Safari: https://fmide.pages.dev/fmViewer, Choose, the file. Said in fmIDE's Make Showcase Viewer… window (on a touch screen), its Help topic, What's new, the viewer's Help (*Opening a viewer on an iPhone or iPad*) and lesson 8.1.
- The viewer's sliders (the owner's request): each is one row, about 42 pixels tall instead of 183 — the name, the slider and the number side by side, − and + left out (the keys, typing and a double tap stay), the model's own number as the notch and the row's tooltip. The sliders' list scrolls on its own: on a computer or an iPad held sideways the Board's two sides scroll apart; on a phone, a narrower window or an iPad held upright, the list sits at the foot of the screen under the bars and charts. A finger swiping the list scrolls it and moves no slider (anything moved before the browser took the swipe is put back). The viewer's own layout only: fmGraph and the shared phone slider are unchanged.
- Tests: group 91 (a made viewer chosen as a file, pages refused, a hostile one), group 93 (the one-row slider, the list scrolling at 390 × 844 and 1024 × 768, a finger's swipe; its range test checks the keys instead of − and +, and its phone test's title says "the sliders' list", changed on purpose). Branch `claude/viewer-ipad-sliders`.

## fmShowcase: making a viewer in fmIDE (phase V3)
- **File → Make Showcase Viewer…** (fmIDE's File tab, App group, after Open fmGraph; a customised ribbon gets it once): a window to choose the title, description, author, licence, file name, the canvases shown and the one it opens on, the periods, the fmGraph boards and where Play starts, then **Make viewer**: one web page (`<id>.html`, downloaded, or the share sheet on a touch screen) showing the model read-only in any browser, offline. The choices are kept in the document; making it again starts from them. With no boards, **Open fmGraph to make one**, and a board made there appears in the window. Blocked in a tutorial's practice. `fm.makeShowcaseViewer` (a Promise; not in macros) and `fm.showcase`.
- The build packs the viewer's page into fmIDE (`<!-- build:viewer-page -->`, `tools/pack.js`): fmIDE grows by about 245 KB (225 KB the packed viewer), to 1.63 MB.
- fmShowcase opens a dropped document that keeps its showcase as its viewer would.
- Help topic *Share a model as a showcase viewer*, What's new, the manual's new Part 8 (lesson 8.1).
- Tests: group 94 in full (the window to the made file opened from disk, the action, practice, the packed page); group 50 (the window with no boards and fmGraph), group 47 (the App group now ends Make Showcase Viewer…, Install fmIDE; the ribbon added once), group 74 (a viewer change runs group 94, not fmIDE's others; the packer runs everything). Branch `claude/viewer-v3`.
- The workspace (a `.fmide` document) is version 14: it may keep `showcase`, what its showcase viewer shows, so making the viewer again remembers every choice (`cleanDocumentShowcase` in `src/shared/fmide-files.js`: a showcase for one model, plain data, 1.5 MB, 16 deep). The 13 → 14 step changes nothing; sample `ws-v13`. fmIDE keeps it like the document's fmGraph boards; ExcelExporter and fmGraph read v14 and leave it alone.
- Opened in fmIDE by mistake, a showcase file, an fmGraph board file and a made viewer (a web page) each say where they open, instead of "isn't an fmIDE file" or "not valid JSON".
- `src/shared/showcase.js`: the showcase from an author's choices (`showcaseFromChoices`, `showcaseBoardList`, `showcaseIdFrom`, `showcaseForFile`) and the made viewer's two data blocks (`fillViewerPage`, every `<` as `<`), for fmIDE's File → Make showcase viewer… and later the batch tool. `tools/pack.js`: a deflate packer that gives the same bytes on every computer, for carrying the viewer inside fmIDE.
- Tests: new group 94 (`tests/94-make-showcase-viewer.spec.js`); 6-formats-fmide and 6-formats-excelexporter (workspace 14, the messages); groups 14, 16, 20, 37, 50 (the saved workspace version is 14 and a newer one 15, changed on purpose). Branch `claude/viewer-v3`.
## fmShowcase, the showcase viewer: the Board (phase V2)
- The viewer's **Board** (phase V2 of `docs/viewer-brief.md`): a showcase's fmGraph boards (or a `.fmide` document's own) open on the Board — the bars and charts drawn by fmGraph's own code, the author's sliders (kept within their range and steps, a typed number too), the scenarios as buttons with Base (a scenario shown exactly, inputs with no slider included; a slider moved leaves it), Play between Base, a scenario or my sliders (■ Stop, Esc, reduced motion's ⇄), Reset, Pin as A with Swap and Unpin, Trace, and Biggest movers folded away. The Logic view's numbers follow the Board, an input moved has a ring, and its card says what it moved from. Board and Logic are tabs (at the bottom on a phone, with the sliders in a row above them). What a visitor moved is kept on that device only, Reset forgets it. Help (? or F1) with the viewer's own topics; **Try the sample**. No editing control exists in it.
- fmGraph: its fragments are split into the **board engine** (reading boards, the calculation with sliders, the figures and drawing of every bar and chart, scenarios, Play's motion, A/B, Trace) and its page and editing, so the viewer takes the engine and none of the editing. Nothing changes in what fmGraph does: its page is pinned in snapshots written before the split (group 92), its styles compared before and after.
- Shared: the calculation's errors in plain words, `src/shared/error-words.js`, for fmGraph and the viewer (each had a copy). Two of fmGraph's messages change by a word: "for example dividing by zero", "an operator this version doesn't know".
- Tests: new groups 92 (`tests/92-fmgraph-board-engine.spec.js`) and 93 (`tests/93-viewer-board.spec.js`); group 91's "nothing of fmGraph's yet" now "only fmGraph's board engine", and its no-editing check allows Play's two choosers (changed on purpose); group 65 the error words; group 74 an engine change reaching the viewer's groups. Branch `claude/viewer-v2`.

## fmShowcase, the showcase viewer: the Logic view and the showcase format (phase V1)
- A new app, `apps/fmViewer.html` (source `src/viewer/`; "fmShowcase" on screen; Apache 2.0), phase V1 of `docs/viewer-brief.md`: a model shown read-only. Its canvases drawn as fmIDE draws them, canvas tabs (a menu on a phone), drag to pan, the wheel, + / −, Fit and a pinch; a tap on a rectangle opens its card — its value in each period shown, how it is worked out ("Revenue = Price × Volume", and with the numbers), the inputs it reads, going to them on their canvas. The numbers on the canvas are those of one period, the first the showcase names (the owner's choice). No editing control exists in it; it makes no network calls and keeps nothing. On the site at `/fmViewer.html` (not linked yet).
- A new file format, `fmIDE-showcase` version 1 (`docs/file-formats.md`), for one model or as a recipe for many; read by `src/shared/showcase.js`. The viewer opens a model with or without a showcase, dropped or chosen, or carried in the page's own data blocks (a viewer made for one model).
- Shared code: the read-only drawing `src/shared/canvas-view.js`; fmIDE's arrow geometry and node sizes (`src/shared/canvas-geometry.js`) and how it writes a value (`src/shared/number-format.js`) moved out of fmIDE with no change to what fmIDE does.
- Tests: new groups 91 (`tests/91-viewer.spec.js`) and 6-formats-showcase (`tests/6-formats-showcase.spec.js`); group 7-ui-fmide gains a test pinning fmIDE's drawing of every kind of node and arrow, written and passing before the move; group 65 the moved functions in Node; groups 64 and 74 know the fourth app (their lists of apps changed on purpose). Branch `claude/viewer-v1`.
## fmGraph: placing the Free chart's pieces on the grid (phase F2)
- Phase F2 of `docs/fmgraph-free-chart.md`: on a computer or an iPad (a finger holds a piece still first, so a swipe still scrolls), a Free chart's piece is dragged across its columns — its stack with it, the pink equal-gap marks and a snap to equal spacing, a piece in a column it can't share swapping with it — and up or down onto a blue guide (on zero, on top of a piece, where a piece ends); away from every guide it keeps where it sat. Shift+click or a box selects several: **Align bottoms**, **Distribute**, **Tidy**. A chosen piece's arrow keys. One undo step each; never in the full screen, a GIF or on a phone. `fmGraph.movePiece`. The Charts tutorial gains a step. No file format change.
- fmIDE's snapping geometry (`computeSnap`'s alignment and equal spacing, `equalSpacingSnap`, the rule of Distribute) moved into a new shared module, `src/shared/snap.js` (`snapPlace`, `equalSpacingSnap`, `distributePositions`), with no change to what fmIDE does.
- Fixed, found while testing: a change made in an fmGraph tutorial less than 0.3 s before Finish or Exit could be saved, while the model from before was being opened again, over the person's own boards for the same model (the sample's); a practice change waiting to be saved is now dropped when the tutorial ends.
- Tests: new group 89 (`tests/89-fmgraph-free-grid.spec.js`); group 58 a test of that fix (failing without it) and the Charts tutorial at 5 minutes; group 41 gains a Distribute test (written and passing before the move), group 65 the shared snapping in Node, and the tutorial's new step. Branch `claude/fmgraph-free-chart-f2`.
## ExcelExporter: fmGraph's Free chart on the Dashboard (phase F3)
- Layout → Use fmGraph boards… now lists a board's Free charts (`docs/fmgraph-free-chart.md`), and Generate draws each on the Dashboard as stacked columns, one category per grid column, following the sliders: per piece a hidden filler above and below 0, per rectangle four series (above and below 0, while negative and while positive), so Excel's own stacking puts every segment where fmGraph does, across 0 and on a moving waterfall end. Beside it, three tables of formulas: the pieces (Sits at, Top, Bottom, End, Check ✓ / ✗, the fillers, Overlaps), the rectangles (From, To) and the series. The owner's choices: a piece hanging back into the one under it is drawn pushed aside, its Overlaps cell saying so; totals in the table only; the key lists each rectangle once. The owner checked the method in Excel on Windows and the iPad first (27 October 2026).
- ExcelExporter's own reader puts a board's pieces right as fmGraph does (unknown `of` / `check`, loops, two pieces in a column); a chart needing more than 255 series is listed as not carried.
- The layout file is version 11 (`kind: "free"` in `cfg.graph.charts`, its `pieces`); the 10 → 11 step changes nothing. Samples `map-v10` and `map-newer-v12`.
- The import's recalculation (`xlRecalc`) knows `ISNUMBER`, which the Dashboard writes.
- Tests: group 90 (rewritten: ExcelExporter's own workbook instead of the hand-made check); groups 6, 59, 67, 77, 80 (the layout's version 11, changed on purpose), 79 (`ISNUMBER`). Branch `claude/excel-free-chart-f3`.

## fmGraph: a GIF of Play
- The owner's idea (27 October 2026): **🎞 GIF** in the full screen's strip makes an animated GIF of the charts shown there (side by side), and **🎞** on every bar's and chart's header (not on a phone, whose full screen has it) one of that one alone — playing between the ends chosen under Scenarios (or those playing now; the play then stops). One swing there and back: Play's own positions at about 15 frames a second (70 ms each), each end held 0.6 s, 720 pixels wide, with the name and where the sliders stand above, looping for ever; written by the shared GIF writer (`src/shared/gif.js`), each frame drawn off the page as the board draws it and turned to pixels as ⇪ Share does, so it works from a file opened from disk and on an iPad. "Making the GIF… N%" with Cancel; the page keeps working. Over 10 MB it stops and says so. The share sheet where files can be shared (an iPad: Save to Files, Photos, Messages), else a download `fmGraph-<name>.gif`. Two charts of the sample: about 0.3 MB in about 2 seconds. Nothing saved, no board file change. `fmGraph.makePlayGif`, `cancelPlayGif`.
- The test map (`tools/test-impact.js`) no longer counts an app named only in a test's comment lines as opened by it, so an fmGraph-only change stays under half the test files (group 74, a new case).
- Tests: new group 88 (`tests/88-fmgraph-play-gif.spec.js`); group 74. Branch `claude/fmgraph-play-gif`.

## fmGraph: full screen for one or several bars and charts
- The owner's idea (27 October 2026): **⛶** on every bar's and chart's header puts it on the whole screen, on any screen (before, only a phone's quick look had ⤢ Show, for one). The browser's own full screen of the whole page where it can (an iPad too; an iPhone has none, so the view just covers the page). Chips in the strip add or take away the board's other bars and charts, by a tap; several share the screen in the grid that gives each the largest drawing. The strip — the chips, ▶ Play / ■ Stop (Play's own, from the ends chosen under Scenarios; a tap in the view never stops it), ⇪ Share where the device shares (a picture of what is shown), ? and × — fades after 3 seconds and comes back on a tap, a key or the mouse; × stays. ×, Esc (only the view: a play goes on), the back gesture or leaving the browser's full screen closes it; the screen is kept on meanwhile. Nothing saved, no board file change. Free charts draw in it as on the board.
- Tests: new group 86 (`tests/86-fmgraph-full-screen.spec.js`); groups 68 and 69 (the phone's Show) unchanged. Branch `claude/fmgraph-full-screen`.

## fmGraph: a chart's key leaves out rectangles at 0
- The owner's idea (27 October 2026): a balance sheet with only cash and a loan lists those two in its key, not every account. A rectangle is left out of a Columns, Lines, Free or Spider chart's key when it is 0 in every period the chart shows, both in the numbers on screen and in the dashed outlines (A, or the model's own numbers); during Play both of its ends count, so the key doesn't flicker. One that can't be worked out stays listed; its bars are still drawn. **+N at 0** at the end of the key lists them too (faded, with their colour boxes), **Hide the N at 0** goes back. One helper, `keyChoice` in `05b-chart-render.js`, decides for every chart. Always on, nothing saved, no board file change.
- Tests: new group 85 (`tests/85-fmgraph-key-zeros.spec.js`); no existing test needed changing.

## fmGraph: the Free chart, columns and waterfalls together (phase F1)
- A new kind of chart, **Free** (`docs/fmgraph-free-chart.md`): one period, made of pieces, each a stack of rectangles in a grid column that sits on zero, on top of another piece, where another piece ends (a waterfall step) or at a number. **Minus** turns a piece's sign round; **Should equal…** checks its total against where another piece ends (✓ / ✗, in words). Edit chart lists the pieces (+ Piece, Sits, the column ← →, Minus, Should equal, the rectangles); **+ From chart…** and the layout menu turn a Columns or Waterfall chart into pieces; Free back to Columns makes a group per piece. A loop is refused in the editor; an error shows the piece as ! and the pieces resting on it as not drawn, in words. `fmGraph.addChart({ layout: 'free', … })` and `chart(id)`.
- The board file is version 13 (the 12 → 13 step changes nothing). A file's loops are put on zero and two pieces in one column with neither resting on the other are moved to the next free column, both counted in words. Never in the template form. ExcelExporter reads version 13 and lists a Free chart in Use fmGraph boards… as not carried yet (the Dashboard comes in phase F3).
- Tests: `BOARD_FILE_VERSION` in the test helpers (`tests/helpers/apps.js`, read from the built fmGraph) replaces the version written out in five groups.
## fmGraph: Play keeps going while you look around
- While **▶ Play** swings, scrolling, a press or tap (a finger scrolling on an iPad counted as one), a key, opening a panel and Edit chart no longer stop it, and neither does another board: Play moves the model's inputs, so the board shown is painted as it plays (`playFrame` notices a redraw). Only ■ Stop, Esc, a slider moved by the person (on any board) or another model stops it. Test group 82. Branch `claude/fmgraph-play-keeps-going`.
## An animated-GIF writer (internal, nothing visible yet)
- `src/shared/gif.js` (`makeGif`) writes an animated GIF with no library — for a GIF of fmGraph's Play, which comes next; fmGraph carries it but nothing uses it yet. Test group 87 (branch `claude/shared-gif-encoder`).

## A tap's copied mouse events known by their own time (all three apps)
- After a finger's tap the browser sends copies of it as mouse events, which the apps leave out (`isEmulatedMouse`, `src/shared/pointer-input.js`). They were recognised only if handled within 1 s of the lift by the page's clock, so a page busy for longer (a big model, a slow device, or a computer running the whole test suite) took them for a real mouse press: a double-tap's rename box in ExcelExporter's Tree View could lose its focus, or the tab fold. Now the lift and the copies are compared by the events' own timestamps (a copy carries the touch's time); ExcelExporter's dropping of a hold's or double-tap's copies (`dropTapCopies`) ends a second after the lift by the same timestamps instead of a timer. Test: group 30.

## fmGraph: one scale for every bar and chart
- Above the bars and charts, beside the shared period, **Scale** puts every bar and chart on every board on one vertical scale: Each its own (as before, and where every model and older file starts), Auto for all (one range that takes in all their numbers on the board shown, moving with the sliders) or Fixed for all (from a min to a max; 📏 fixes it at what they show now). A bar or chart keeps its own by choosing Auto scale or Fixed scale in its scale list, whose first choice is now Shared; the Tornado and the Spider keep their own. Not on the phone, whose views follow it. `fmGraph.setCommonScale`, `commonScale`, `scaleShown`, `setScale(id, 'shared')`.
- The board file is version 12: `commonScale` and a widget's `ownScale`; every follower still writes the scale it shows (under Auto for all the range when the file is written, rounded as 📏 rounds it), so ExcelExporter (now reading up to 12) gives its Dashboard charts the same axes. Older files open unchanged. Branch `claude/objective-merkle-f14472`.
## fmGraph: Play between two scenarios
- Under the scenarios, **▶ Play** swings the model between two ends and back, like a pendulum, until stopped: each end a scenario, the model's own numbers or the sliders now. Every number the ends set differently moves in a straight line, the positions spaced by a cosine (slow at the ends), 2 s a swing with 0.6 s still at each end; the bars, charts, sliders, dock and mixer follow, the dashed outlines mark the first end, the Tornado and Spider hold still and Biggest movers waits.
- Each position is worked out once (a slow model works them all out ahead, fewer of them when that would take long). ■ Stop, Esc, a slider moved or another model stops it (any key, press or another board did too, until the branch above), and everything is as it was: no slider changed, nothing saved, no undo step, not in the board file. With reduced motion there is no motion: the second end against the first's outlines, ⇄ to step. `fmGraph.play`, `stopPlay`, `stepPlay`, `playing`; test group 82.
## fmGraph: remove all of a Tornado's or Spider's inputs
- Edit chart has **× Remove all inputs** beside + Input and ↻: it empties the chart's list in one undo step, so the person picks only the inputs they want with + Input (or brings them all back with ↻ or Undo). An empty chart says what to do — "No inputs yet: in Edit chart, + Input adds one, or ↻ takes the 4 that reach Profit." — instead of saying none reaches the output. The board file is unchanged: an empty list was already kept.
- ExcelExporter's Use fmGraph boards… leaves out a Tornado or Spider left with no inputs to move (emptied in fmGraph, or none of its inputs in this model) and says so under Not carried; before, it was listed with 0 inputs and dropped silently at Generate.
## A grid of colours in every colour box (all three apps)
- A colour box in fmGraph, fmIDE or ExcelExporter opens a grid of ready colours under it: greys, twelve colours in six shades, fmGraph's chart colours and the colours already in use (the board's, the model's and presets', the Excel style's and rows'). More… opens the browser's own colour box for an exact colour. In fmGraph, **Automatic** at the top goes back to a rectangle's automatic colour (a waterfall step's by direction, the Tornado's usual colours), one undo step: until now nothing showed what that colour was. Keyboard (Enter or Space, the arrows, Tab, Esc), touch and screen-reader names. Windows browsers showed only number fields; an iPad showed a grid. One shared file, `src/shared/colour-grid.js` (Apache, in ExcelExporter too: the owner's decision of 27 October 2026). Branch `claude/colour-grid-picker-1c5e83`.

## fmGraph: one colour per rectangle, shared by every board
- A rectangle has one colour on its slider, its bars and every Columns, Lines, Waterfall and Spider chart, on every board of the model; changing it anywhere changes it everywhere. Sliders have a colour box and a stripe of their rectangle's colour (the phone's dock and mixer show the stripe). A rectangle not coloured takes the chart colours in the order it first appears in a chart; a waterfall step keeps its colour by direction until one is chosen. The Tornado's Low and High stay the chart's own.
- The board file is version 11: `colours`, the chosen colours; every widget still writes the colour it shows, so ExcelExporter (now reading up to 11) and older readers show the same. Older files keep their colours, the first one winning where charts disagreed, with a note. `fmGraph.setColour` takes a slider too; new `fmGraph.rectColour` and `fmGraph.colours` (branch `claude/fmgraph-shared-colours-e9c229`).
## fmGraph: long lists scroll in their window
- Attach to template…, Export for a template…, Add boards from templates… and fmGraph's questions are never taller than the screen: the title and the buttons stay, and the list (or a long question) scrolls inside the window, by finger or mouse. Before, a model with many canvases made from templates gave a list that ran off an iPad's screen with nothing to scroll (the owner's report, 26 October 2026; branch `claude/attach-template-scroll-b4d8a8`). Test group 54.

## ExcelExporter: renaming in the Tree when the selection bar moves the list
- The first click on a row brings up the selection bar, which pushes the list down. A double-click whose second click then lands in the gap between the bar and the list, or a double-tap whose second tap lands on a tab's heading, now renames the row, as it already did on the bar itself or a row. Before, nothing happened, or the box closed at once and the tab folded. Seen on Windows, where the bar's buttons wrap onto more lines (branch `claude/tree-rename-fixes`).

## The user manual, one click from Help
- Each app's Help panel has a link at its top, **📖 The user manual, step by step (online)**, to the manual on the site: fmIDE's to the contents, ExcelExporter's to Part 5, fmGraph's to Part 6. fmIDE's welcome card has it too. It opens in the browser on the person's click; the apps still make no network calls of their own (the shared panel's `options.manual`, `manualAddress`).
- What's new in all three apps, and a sentence in each app's first Help topic.

## The user manual on the website
- The manual (`docs/manual/`, 67 lessons) is now also on the site, at `/manual/`: a page per part, built with every site build by `tools/build-manual.js` — plain HTML with no JavaScript, under the help pages' security policy, not part of the offline copy. A lesson's Help topics link to the help pages; files of the repository link to GitHub.
- The build checks the manual: a lesson naming a Help topic or tutorial that doesn't exist (or by another title), a lesson without its card, a link or anchor that leads nowhere, or a lesson the contents don't link stops it. Test group 81.

## The library: sharing again after attaching or a takedown
- The library checker accepts the owner's own version shared again with another Excel layout or fmGraph board (fmIDE attaches them without a new version), as a note; everything else about the version must be the same. A version shared again from someone else's pack is still an exact copy.
- The account that took one of its own packs down may share that pack's versions again (a note); any other account is still refused. The remaining errors say what to do in fmIDE. The library repository moves its `checker.json` to this commit to use it.

## ExcelExporter: Collapse all and Expand all in the Tree
- Two buttons in the Rows panel's head, shown with the Tree, fold or unfold every tab at once (`#btnTreeCollapseAll`, `#btnTreeExpandAll`). The folds stay unsaved, as a single tab's always were.

## ExcelExporter: exact number formats
- A row's own format in the Tree View may carry Excel's own number format code (Excel number format, such as `#,##0;(#,##0)` or `0.0"x"`), written exactly and before any other number format; a code that can't be used is refused. Reset to the Excel style clears it.
- Importing an Excel model keeps each row's own code exactly (the one most of its period cells use), so the generated workbook shows the original's formatting.
- The layout (mapping) file is version 10 (`style.excelFormat`); version 9 files open unchanged. Module layouts keep the code too, still version 2.

## fmIDE and the library: a readable pack file name
- Save as Library Pack… names the file `<title> (<first 8 characters of the id>).fmide-pack.json` (`libraryPackFileName`; the title without the characters Windows or macOS refuse, control or invisible characters, at most 80 characters; a title with nothing left gives `<id>.fmide-pack.json`). The pack checker takes any name ending in `.fmide-pack.json` in the library's `packs/` (the id is read from inside the file; two files with one id are still refused), and the catalogue publishes each pack under its id, so the site's addresses, `index.json` and Browse Library are unchanged. The library repository moves its `checker.json` to this commit to use it.

## fmGraph: lines charts
- A new chart kind, Lines: several rectangles over the periods, a line each, with points and their numbers where there is room, the model's own numbers dashed once a slider changes them, errors as gaps listed in words, the key's swatches for colours, the fixed scale; its periods follow the shared period as a Columns chart's do unless it keeps its own; switching between Columns and Lines keeps the rectangles and periods. Board file version 10 (`layout: "lines"`, `lines`); never in the template form. `fmGraph.addChart({ layout: 'lines', … })` and `chart(id)`.
- ExcelExporter reads board files up to version 10 and draws a lines chart on the Dashboard as an Excel line chart, a series per rectangle from its row; the layout file is version 9 (`cfg.graph.charts` may hold `kind: "lines"`).

## fmGraph: goal seek
- A Goal seek panel under the sliders: Set [rectangle] in [period] to [number] by changing [slider] → Seek finds the slider's value (the number set, or the % change), the other sliders as they stand, and puts the slider there. It looks through the slider's range, then further out (to ±1,000,000,000), and narrows down with Brent's method; values the model can't work out are skipped, a jump past the number (a step, or dividing by zero) is no answer. Found outside the range: the range widens (its step kept). Not found: it says what the rectangle stays between. At most 400 runs of the model or 3 seconds. Nothing new in the board file; `fmGraph.goalSeek(…)` for scripts; hidden on the phone layout.

## ExcelExporter: running totals in an imported Excel model
- Importing an Excel model translates a running total, `SUM($D$8:D8)` (one row, from a fixed period column to this period's), as the previous period's total plus this period's value through a period shift: in the row itself when it is the whole formula, else in a shared rectangle "Running total of …" that the formulas read; a total from a later period starts there. An average or a sum over several rows growing along the periods still keeps Excel's numbers. New sample `tests/fixtures/excel-import/06-running-totals.xlsx`.

## fmGraph: one period for every board
- A shared period above the bars and charts — periods for bars and Columns charts, a year for the one-period charts — that every bar and chart on every board follows unless it keeps its own (its period list's first choice is Shared). Board file version 9 (`sharedPeriods`, `ownPeriod`); older files keep each chart's periods (the upgrade marks them own). ExcelExporter reads version 9.

## fmGraph: find a rectangle by typing
- Every rectangle list (bars, sliders, chart steps, groups, outputs, inputs) opens a search box: the Command Launcher's fuzzy match, now shared (`src/shared/fuzzy-match.js`, moved out of fmIDE), best match first with the canvas beside each; ↑ ↓ Enter, Esc.

## fmGraph: a slider's Range and step stays open
- Changing From, to or step kept the slider but redrew the board, which closed Range and step and lost the cursor; it now stays open through any redraw (Undo aside), and the cursor stays in the box Tab or a click moved it to.

## ExcelExporter: sliders on the Inputs tab, easier to read
- Each Dashboard slider on an input gets a row of its own under the input (its Value in its periods; a set slider's while Use is ticked, else blank), grouped with the sensitivity rows; the input's own row lays them over its base with the same formula in every period: `IF(ISNUMBER(E12),E12,…)` for a set slider, `(…)*(1+E12)` for a change by %.

## ExcelExporter: sensitivity on the Inputs tab, easier to read
- A moved input's base row carries its name; two rows under it gather the Sensitivity tabs' parts (% change, change by amount), grouped in Excel's outline; its own row ("Unit Price after sensitivity", or "after sliders") reads them, `(E10)*(1+E11)+E12`. The built-in Excel writer can group rows (`ws['!rows']` levels).

## ExcelExporter: space between the Inputs tab's groups
- On the Inputs tab, every group header after the first gets an empty row above it (made and remade with the headers; Re-apply layout adds them to a layout made before).

## fmIDE and ExcelExporter: the Excel layout travels with the document
- A `.fmide` document (workspace v13) may carry its model's Excel layout, `excelLayout`. ExcelExporter opened from fmIDE sends each layout change back, and fmIDE keeps it with the document (an unsaved change); ExcelExporter uses a document's layout when the browser keeps none for the model, rectangles added since joining their tab. Save for fmIDE, after importing an Excel model, writes a `.fmide` with its layout. Older documents open as before.

## ExcelExporter: the first year through the shared switch
- An imported formula reading the column before the first year reads the canvas's shared switch rectangle ("Up to 2020") in that year instead of its own year test; the formula stays live.

## ExcelExporter: the round trip
- After Generate, an imported model's workbook is recalculated in the browser from its own formulas and every imported formula cell is compared with the value the original workbook saved; the message and the import report say how many match.

## ExcelExporter: imported models keep the workbook's look
- After Import, each row and title has its look from the workbook as its own format — bold, text colour (theme colours and tints too), fill, the lines above and below, and the number format as the nearest of ExcelExporter's kinds.

## ExcelExporter: imported models keep the workbook's layout
- After Import, each tab has the original sheet's rows in the same order, a label row for each title and an empty one for each blank row, with no Inputs / Calculations / Outputs sections; the numbers written in formulas are written in the formulas again (Constant), with no rows of their own. fmIDE's canvas leaves space where the sheet had titles and blank rows.

## ExcelExporter: one switch for the actual years
- An imported row with one formula for the actual years and another for the forecast reads one shared rectangle per canvas, such as "Up to 2024" (1 up to that year, 0 after), instead of its own year test; its typed years are its own numbers.

## ExcelExporter: a canvas per section
- Importing an Excel model can give each section of a long sheet (its headings with blank rows above them) a canvas of its own: the import window's "One canvas per section", ticked for a sheet of more than 40 rows. Rows read each other across the canvases through aliases.

## ExcelExporter: tidier imported models
- An imported row's typed actuals, the cells that differ from its formula and an opening balance are now the row's own numbers in those periods (ticked under 🕒 "Which periods use this rectangle's own number?"), so its tree is the formula alone: no "(typed)" rectangle, no period test, no "Revenue: 5" box. A real three-statement model went from 151 rectangles and 172 operators to 81 and 67, every cell still agreeing with Excel.
- Both apps: a ticked period of a wired rectangle with no typed number uses its number for that period. A rectangle with a typed number calculates exactly as before.

## fmIDE: large models scroll all the way
- The canvas grows to hold every node of the canvas shown (with room beyond, at any zoom), instead of being a fixed 3600 × 2400 area: a large model, such as an Excel model imported by ExcelExporter, can now be scrolled to its end. Never smaller than before; at most 100,000 pixels either way.

## ExcelExporter: importing models with actuals and a forecast (step 20, after a real model)
- A row whose actual years are typed and whose forecast is a formula (or with one formula for the actual years and another for the forecast) is imported **in parts**: it reads its typed numbers in the actual years and its formula in the forecast, instead of keeping the forecast as fixed numbers. A formula reading the column before the first period reads that cell, as Excel does (a blank is 0). Two rows reading each other in different years are no longer taken for a circular reference.

## ExcelExporter: importing an Excel model (step 20)
- **File → Import Excel model…** (or an `.xlsx` dropped on the page) reads a financial model built in Excel and rebuilds it as an fmIDE model: a canvas per sheet, a rectangle per row (its label and unit), an input's numbers per period, assumptions, opening balances, and each row's formula as operators, period shifts and aliases. SUM, MIN, MAX, AVERAGE, IF, IFERROR, AND, OR, NOT, ROUND, ROUNDUP, ROUNDDOWN, CHOOSE, ABS, LN, EXP, SQRT, INT, TRUNC, MOD, POWER and the arithmetic and comparison operators are translated; a reference to the column on the left is a period shift.
- A window first shows what was found on each sheet — the header row of periods, the period, label and unit columns, each row's kind — and each can be changed, or a sheet left out.
- After Import, a report compares every calculated cell with the value Excel saved for it, and lists what was kept as Excel's saved values and why (lookups, sums across the periods, dates and text, circular references, other functions) and the cells unlike the rest of their row. File → Import Report… opens it again; **Save for fmIDE** writes the model as a file fmIDE opens.
- The workbook is read by ExcelExporter's own code, in the browser: no library, nothing uploaded, macros never read or run; limits on sizes, sheets, cells and formulas refuse a hostile file. No file format changed: the model is an ordinary system file.

## ExcelExporter: the Dashboard's chart tables tidied (after step 19)
- The data tables behind the Dashboard's charts (a waterfall's workings, the table of a columns chart with several groups) now sit beside the charts, from column N, in columns of their own width instead of the slider table's; each table's title has a row of its own, so the names beside it no longer cut it off (found in the owner's check on the iPad). The charts and their numbers are unchanged.

## ExcelExporter: fmGraph's charts on the Dashboard, and step 19 finished (step 19, phase B5)
- **Layout → Use fmGraph boards…** lists the picked board's **bars and charts** and draws them as Excel charts on the Dashboard, under the sliders, in the board's order (wide charts the full width, narrow ones two to a row): a bar is a column chart of its row; a columns chart stacked columns (with several groups, from a small table under it, so each group stacks on its own); a flow a stacked-column waterfall over rows of formulas under it — Value, From, To (the running total, as fmGraph works it out), and what Excel stacks: an invisible base, then Total, Rise and Fall above and below 0, so a bar crossing 0 is drawn right. They follow the sliders and the Global Case. Titles, names, the colours picked in fmGraph and a fixed scale come along; before Excel recalculates the charts show fmIDE's numbers. A scenario waterfall is not carried (said in the window). A layout with charts but no sliders still gets a Dashboard.
- The layout file is now **version 8** (`cfg.graph.charts`); version 7 files open as they are.
- The Excel writer: a chart's value axis may have a fixed minimum and maximum, a bar its own colour, and a series no legend entry of its own.
- The Dashboard's note now names Excel on the iPad and iPhone too, where a scroll bar or check box shows as "This version of Excel doesn't support this control" (found by the owner); Typed and Use still work there.
- Help: ExcelExporter's topics "fmGraph in Excel" and "fmGraph's charts on the Dashboard"; fmIDE's and fmGraph's help point to them. fmIDE has a new tutorial, **fmGraph boards in Excel**, whose practice model comes with a board.

## ExcelExporter: fmGraph's sliders on a Dashboard (step 19, phase B4)
- **Layout → Use fmGraph boards…** lists every board's **sliders** (a slider on several boards once) and turns them into a **Dashboard** tab, the workbook's first: per slider a form-control scroll bar, Position (its cell), Typed (a number typed wins), Value, a **Use** check box for a set slider, and Min, Max and Step. On the Inputs tab each slider is laid over the input's Global Case in its own periods, in the board's order as fmGraph does, before the sensitivity parts. The workbook opens on fmIDE's numbers (Use off, changes at 0). A note on the tab: scroll bars and check boxes don't show in Excel on the web or always in LibreOffice; Typed and Use always work. Past 30,000 steps the step grows, and the window and Generate say so.
- The layout file is now **version 7** (`cfg.graph.sliders`); version 6 files open as they are.
- **The Excel writer's form controls open on the iPad**: Excel on an iPad offered to repair a workbook with scroll bars or check boxes (found by the owner). Each control is now also written as a hidden shape in the sheet's drawing, and the controls list in Excel's own wrapper, as Excel writes them.

## ExcelExporter: fmGraph's Tornado and Spider become analyses (step 19, phase B3b)
- **Layout → Use fmGraph boards…** lists the picked board's **Tornado and Spider charts** and adds them as sensitivity analyses: a Tornado and a Spider moving the same inputs alike become one (both outputs, the Spider's points), any other chart one of its own; an input hidden in fmGraph is written with Show 0. They are marked fmGraph in the panel's list; using the window again replaces only those, after asking.
- The layout file is now **version 6** (an analysis's `origin`, an input's `show`); version 5 files open as they are.

## ExcelExporter: several sensitivity analyses (step 19, phase B3a)
- The Sensitivity panel lists up to 10 analyses: **+ Add**, a **Name** for each (its tab's name), ↑ ↓ to order them, × to remove one (asking first when it has settings); click one to edit it. Each writes its own Sensitivity tab ("Sensitivity", "Sensitivity 2"…) with its own Data Table, Tornado and Spider.
- An input moved by several analyses keeps one Base row; its own row adds their parts: (base) × (1 + Σ % parts) + Σ amount parts, so each Data Table still moves one input at a time. With one analysis the workbook is as before.
- The layout file is now version 5 (`cfg.sensitivities`); a version 4 file, or a layout kept in the browser, opens with its one analysis named "Sensitivity". The first analysis is also written in the old form, `cfg.sensitivity`, so an older ExcelExporter still finds it.

## ExcelExporter: fmGraph's scenarios become Global Cases (step 19, phase B2)
- **Layout → Use fmGraph boards…** turns the scenarios saved in fmGraph into the workbook's Global Cases: case 1 is Base (fmIDE's numbers), then one case per scenario, named after it. Each input a scenario moves gets row scenarios on the Inputs tab: a set value in the scenario's periods (the others link to scenario 1), a % change a live formula on scenario 1. A window lists the scenarios with tick boxes and what can't be carried (an input inside a block, a rectangle the model hasn't got, past 50 cases or 20 row scenarios); Generate lists them again. It asks before replacing cases in the layout.
- The boards come with the model from fmIDE (Open ExcelExporter now sends the document's boards) or a `.fmide` document, or from a board file: **File → Import fmGraph boards…**, or dropped on the page. ExcelExporter reads them with its own reader of the documented format (versions 1–8).
- What was used is copied into the layout: the layout file is now version 4 (`cfg.graph`); version 3 files open with none.

## fmGraph: Tornado and Spider — each input's Low and High (step 18, phase A2)
- A Tornado's or Spider's Edit chart now has a row per input: shown or not, the input, by a percent or an amount (% / ±), Low and High, with Low and High in the input's own numbers under it ("Now 10: 9 … 11 in Year 1") and a note when an input is 0. + Input, ↑ ↓ and ×; an input already listed is refused. No file format changed (version 8 already carried these).
- The Trace and compare tutorial ends with a Tornado on Profit (now 4 minutes).

## fmGraph: Tornado and Spider charts (step 18, phase A1)
- Two new kinds of chart, chosen at a chart's top: a **Tornado** (one bar per input from its Low to its High, largest swing first) and a **Spider** (a line per input through points from Low to High) for one output in one period. Each input is moved on its own, in every period, by a percent or an amount, around where the sliders stand now; moving a slider measures them again. A new one measures the first calculated rectangle with every input that reaches it; Edit chart chooses the output, the period and the Spider's points. The same meanings and limits as ExcelExporter's Sensitivity (at most 50 inputs, Low and High within ±1e9, 1–10 points).
- Saved with the board: the board file is now version 8 (charts of layout `tornado` and `spider`); version 7 files open as before; an older fmGraph asks first and shows these charts empty. Never in a template's board. `window.fmGraph.addChart` takes the new layouts and `fmGraph.chart(id)` gives their Low, High, swing and points.
- On a large model these charts are worked out once the sliders stop ("Working out…").

## ExcelExporter's Excel writer: a form control is never too small to see (step 19, B0)
- A scroll bar or check box placed with its end corner not past its start was written 0 cells wide or tall, so Excel drew nothing (found by the owner opening the sample in desktop Excel: the Other tab's scroll bar was missing). Every control now covers at least one cell each way.

## ExcelExporter's Excel writer: form controls and stacked charts (step 19, B0)
- The built-in Excel writer can now put **scroll bars** and **check boxes** on a sheet, each tied to a cell, alongside the sheet's charts, and draw **stacked** (and 100% stacked) bar charts with a series that draws nothing — the pieces step 19's Dashboard and waterfall charts will use. Nothing in ExcelExporter uses them yet, so its workbooks are unchanged. No external library.

## fmGraph: boards share where the sliders stand
- Every board shares slider positions by default: a slider moved on one board moves the numbers on every sharing board, and a like slider there (same rectangle, periods and kind) stands in the same place. Each board still shows only its own sliders; "Also moved on other boards" names the others counting.
- Untick "Share slider positions with other boards" (☰ on a phone) to give a board its own positions, as before; its tab is marked ◇. Kept with the board: the board file is now version 7 (`ownSliders`); version 6 files open with every board sharing.

## fmGraph: fold sliders, a Sliders column that stays on screen, dragging on an iPad
- A slider folds (▾ / ▸) to its name, the slider and its number; Collapse all / Expand all beside the Sliders heading. Kept with the board: the board file is now version 6 (`folded` on a slider); version 5 files open with every slider unfolded.
- On a wide screen the Sliders column stays beside the bars and charts as the page scrolls, and scrolls on its own when it is longer than the screen.
- The handle (⠿) now drags by finger in Safari on an iPad, which used to scroll the page and cancel the drag.

## fmIDE: a plug name typed and clicked away from is no longer lost
- The plug editor (🔌) adds a typed name when you click elsewhere. A click that came very soon after the editor opened could close it without adding the name; it now always adds it. Found because a test of it failed on GitHub's slower machines.

## ExcelExporter: attach a module's layout to its template, no file in between
- With ExcelExporter opened from fmIDE, a module's tab (🧩) has **📎 Attach**, and **Layout → 📎 Attach to Template…** lists the model's modules. Either sends the module's layout as the model shows it (its own tab, and its block instances' tab) to fmIDE, which asks, attaches it to the canvas template's latest version and answers; the answer shows under Tabs. It is the same layout fmIDE's **📎 Attach Excel layout…** takes from a file, which still works. No file format changed.
- fmIDE now asks and answers the same way for fmGraph's **Attach to template…** and ExcelExporter's, through one piece of code.

## fmGraph: a fixed vertical scale
- A bar or chart in fmGraph can be drawn on a **fixed scale**, from a min to a max you choose, instead of Auto (which stretches to the numbers shown, as before, and is still the default). A slider moved then shows its change as a change in size. **Fixed scale** takes what Auto shows, rounded; the numbers can be typed; **📏** fixes it again at what Auto shows now. A number past the scale is drawn to its edge with ▲ or ▼, its label still the number itself. For a bar it sits beside its colour; for a chart, in Edit chart.
- Saved with the board (in the browser, board files and `.fmide` documents): the board file is now version 5; older files open on Auto. A template's board doesn't carry it.

## fmIDE on a phone: every input by the shared rule
- Inputs on a phone now lists every input rectangle by the shared rule, the ones ExcelExporter gathers on its Inputs tab, including those with no number typed yet ("No number yet (counts as 0)"). Before, a model whose template rectangles had no numbers showed no inputs. A rectangle holding a formula is still left out, and a block's Input rectangles on a canvas used as a block, as in ExcelExporter.

## ExcelExporter on a phone: make the workbook and share it (step 17, P3)
- On a phone, ExcelExporter is **one screen**: the tabs the workbook will hold (with row counts), where it differs from fmIDE, the file name (tap to change it) and **⬇ Make the workbook**, which hands the `.xlsx` to the phone's share sheet (a download where the browser can't share files). The layout, Excel style and Sensitivity set up on a larger screen are used; **☰** has Open a model file…, ↻ From fmIDE, Help and **Full app**.
- fmIDE's phone layout gains **More (☰) → 📊 Make Excel**, which opens it with the model. Tablets and computers are unchanged; no file format changed.

## fmIDE on a phone: share the document, open fmGraph, install (step 17, P2b)
- **More (☰) → ⇪ Share the document** hands the `.fmide` file to the phone's share sheet (a download where the browser can't share files). A shared copy leaves the document unsaved until Save.
- **More (☰) → 📈 Open fmGraph** opens the model in fmGraph's phone layout.
- On the site, a note at the top of Inputs says why and how to install fmIDE (a browser may clear what it keeps; Safari on an iPhone after some weeks without a visit), until Got it; **⤓ Install fmIDE** stays in More (☰). No file format changed.

## fmIDE on a phone: Inputs, Watch and the canvas to look at (step 17, P2a)
- On a phone fmIDE opens to the numbers: **Inputs** (every input with a number, by canvas, searchable, each with the phone slider), **Watch** (☆ any rectangle; how far it has moved since the document was opened), **Canvas** (to look at; a tap on a rectangle shows its value in every period and how it is worked out, in words) and **More** (Open, Open Recent, Save, Help, Full app).
- A change is a real change to the model: one undo step per move (↶ ↷ at the top), the document marked unsaved, the autosave. An input with a number per period changes in the period shown, or **All periods by %**. An input in a block says how many blocks use it.
- The Watch list is kept in this browser, per document, never in the file. Tablets and computers are unchanged; no file format changed.

## fmGraph on a phone: the mixer, Show, holding A, Share (step 17, P1b)
- **The mixer**: a phone turned sideways shows the sliders as faders at the screen's two edges, under the thumbs, the board between them; several fingers move several faders at once. Sliding a finger sideways, away from its fader, makes it finer. A tap on a fader's name puts another slider there (remembered per board).
- **⤢ Show**, from a bar's or chart's quick look (holding a chart now opens one too): one on the whole screen, the screen kept on while it shows; ×, Esc or the back gesture ends it.
- **Holding A** on a scenario card (scenarios are cards on a phone) or on the compare strip shows those numbers until the finger lifts; a quick tap still compares.
- **⇪ Share** a picture of the board or of the chart shown, or the board file, through the phone's own share sheet (downloads where it can't); the picture is drawn on the phone.

## fmGraph: a layout made for a phone (step 17, P1a)
- On a phone (a touchscreen whose shorter side is under 600 pixels) the bars and charts fill the screen and the sliders sit in a **dock** along the bottom, one at a time and large; a swipe along it for the next, its handle to see them all or put it away.
- **A phone slider**: grabbed anywhere without a jump; **finer by sliding the finger up** (×½, ×¼, ×⅒); a **notch** at the model's own number with a tick (felt on Android, with a switch); − and + (repeating when held); a tap on the number to type one; a double-tap to go back.
- **Boards by a swipe** sideways, or ‹ ›; **holding a bar** shows every period against the model's own numbers, with 🔍 Trace; **☰** holds the rest, and **Full app** shows the whole page on a phone (remembered).
- Building and arranging boards, and the tutorials, stay on a tablet or computer. Tablets and computers are unchanged; no file changed.

## ExcelExporter: tab names with an apostrophe
- A tab named with an apostrophe (a canvas called "Bob's Model", or a tab renamed so) gave formulas Excel can't read (`'Bob's Model'!E4`), so Excel reported a problem with the file. The apostrophe is now doubled in formulas (`'Bob''s Model'!E4`), as Excel needs.
- A tab name can no longer start or end with an apostrophe, which Excel refuses: such apostrophes are dropped (`'Q1'` becomes `Q1`).

## ExcelExporter: the Tornado and Spider charts
- The Sensitivity tab comes with a **Tornado** chart (each input's Low and High as bars either side of the base, the largest at the top) and a **Spider** chart (each input's line from Low to High), reading its tables, so they follow every change in Excel. **Charts** in the Sensitivity panel puts them on their own tabs or on the Sensitivity tab.
- ExcelExporter's own Excel writer writes bar and line charts, and chart tabs. No library was added.

## ExcelExporter: Sensitivity — the Tornado and Spider tables, live in Excel
- A **Sensitivity** panel (under Inputs & scenarios): pick the outputs to watch, the period, and the inputs to move — each by a **%** or an **amount**, from its Low to its High.
- The workbook gets a **Sensitivity** tab: an Excel **Data Table** (What-If Analysis) works the output out with each input at each point from Low through the base to High, live; the **Tornado** table sorts the inputs by how much they move it, the **Spider** table lists each one's line. The output, the period, Low, High and which inputs show can all be changed in Excel. fmIDE's own numbers are written into the table too.
- On the Inputs tab, a moved input gets a **Base** row and its own row reads the Sensitivity tab — unchanged unless that tab's Input moved cell names it.
- The mapping file is version 3 (`cfg.sensitivity`); version 2 files open as before, with Sensitivity off.

## fmIDE and fmGraph: an operator with nothing wired in gives 0
- An operator with nothing wired into it (such as a socket nothing is plugged into) gives **0** in the shared calculation, as ExcelExporter always wrote it, instead of "?" — which spread to everything reading it, up to totals on other canvases and the fmGraph bars showing them. fmIDE, fmGraph and the workbook now agree; ExcelExporter no longer lists such operators under "differs from fmIDE".
- A rectangle, or a block's input, fed only by such an operator is still an input and uses its own number. Operators with named inputs (`if`, `choose`, the rounding ones) with an input missing are still errors, as in Excel.

## fmIDE: a quick menu choice after cancelling an arrow by touch
- On a touchscreen, after a tap on empty canvas cancels **Draw arrow from here**, a node's menu chosen straight away (within 0.8 s) works again; before, that choice was silently ignored.

## fmIDE and fmGraph: sharing a pack in the community library, step by step
- **Share in the Community Library…** (File tab, Library group; `shareLibraryPack`): a window with the steps in short, **Open the upload page ↗** (the library's GitHub upload page for `packs/`, opened in the browser — fmIDE sends nothing itself) and the step-by-step guide. It also opens after **Save as Library Pack…**, naming the file saved. A customised ribbon gets the command once (`ui.libraryShareAdded`).
- **A pack is saved named after its id** (`<pack id>.fmide-pack.json`), the name the library requires, instead of its title.
- **Help:** fmIDE's new topic "Share your pack in the community library" (every step from making a GitHub account to the pack appearing in Browse Library, for people who don't know GitHub); fmGraph's "Sharing a board with everyone".

## fmIDE: removing templates' old versions
- **🧹 Remove old versions** beside a template's name in the Templates window removes every version of it but the latest; **🧹 Remove older versions** under the list and the command **Remove Older Versions of All Templates…** (`removeOldTemplateVersions`, Command Launcher) do it for every template. Both ask first and can't be undone.
- A version still in use stays: one a canvas in the open model is linked to, one a system template's canvas (among the versions that stay) is linked to, or one a recipe (among those that stay) is pinned to; the question names each and why. The latest version always stays, so numbers are never reused. No file-format change.

## fmIDE: system templates keep their canvases' links
- **Save System as Template** (and ⤴ Save as new version of a system template) keeps each canvas's `template`, its link to the canvas template it came from, as Save System does. A system added back from the template (Add or replace) has its canvases linked again, so they offer their template's updates and ExcelExporter lays them out as modules (their attached and remembered Excel layouts). No file-format change; system templates saved before hold no links until saved again.

## fmIDE: stepping through a macro keeps its variables
- **▶ Run selected step** keeps the variables the steps already run saved, until the Macro Builder closes or another macro is chosen (it started every step with none, so the second step of a macro using `$t1` stopped).
- **Undo while recording** takes back exactly the steps recorded since the undone change (each undo point is numbered); an undone change that was never recorded — a node dragged back to where it was — no longer takes an unrelated step with it.
- The Macro Builder marks with ⚠ a step reading a variable no step before it saves; running it says so and lists the variables the steps do save.

## fmIDE: macros that keep working, and help to write them
- **Insert Template saves what it made** for later steps (`$t1`): the canvases it adds — a system template's in its order (one merged into yours: yours), a recipe's one per part, in order (a part skipped as already here: that canvas) — or the nodes it puts on this canvas. `fm.insertTemplate` returns them (a recipe's result gains `parts`).
- **The recorder copes with a different model at run time**: a later step refers to the canvas a template made through its variable, not its name; a template's node with no name of its own by its place on that canvas (`@all[3]`, new); skipping the recipe parts already here is recorded as `skipExisting`; a reference that may not hold (a node of this model by id, a node made but not saved, an automatic plug alias, a Paste whose Copy wasn't recorded) gets a ⚠ note, and the Macro Builder says so when recording stops.
- **Ids you can see**: a canvas tab's tooltip ends with its id; **Copy Reference** (Macros tab; on a tablet, a node's menu) copies how a step refers to the selected nodes or the canvas; the step boxes offer same-named canvases and the selected nodes by id. A customised ribbon gets Copy Reference once (`ui.copyReferenceAdded`).
- The Macro Builder names the result of a step that makes something; the messages that stop a macro list the ids to choose from and say what to do; its reference card covers canvases.
- **Help**: a Macros group of six topics (building a macro, variables, references, macros that work every time, when a macro stops).

## fmIDE: recipes within a recipe
- A recipe's part may be **another recipe**, built in its place (as deep as eight). The recipe window offers recipes as parts (never one that leads back to it); the Templates window lists the canvases a recipe inside builds, with Skip boxes; `fm.saveRecipe` takes recipes; `fm.insertTemplate`'s `skip` counts the canvases built. Packs carry recipes inside with their parts; the pack checker checks loops and depth. No file version changed.

## fmIDE: moving between canvases from the keyboard
- **Next Canvas** (Alt+Page Down) and **Previous Canvas** (Alt+Page Up), round the ends; in the Canvas group of the ribbon (added once to a customised ribbon, `ui.canvasSwitchAdded`), the Command Launcher and macros (recorded as Go to Canvas).

## fmIDE: a tidier Templates window
- **▾ Expand all / ▸ Collapse all** over the Templates tree (kept in your own UI settings, like each group's state).
- The buttons are rearranged, none renamed: one toolbar (save on the left, Export / Import on the right), ✎ Edit info and 🗑 Delete beside the template's name, its actions in one row, Remove duplicates and Clear all under the list.

## ExcelExporter: a row's border, side by side
- **🎨 on a row in the Tree View** sets its border's Top, Bottom, Left and Right separately (and the custom row's editor in By Excel Tab the same), instead of one box for all four. The row's format in a layout or mapping file gains an optional `border.sides`; without it a border is on all four sides, so every older layout looks as before (no file version change).

## Long messages fit the screen; .fmide files open on an iPad
- **fmIDE**: a long message or question (building a recipe lists every socket nothing feeds) scrolls inside its window; its buttons always stay on the screen, a tablet's included.
- **ExcelExporter**: the list of where the workbook will differ from fmIDE shows its first three lines, **Show all** opens the rest (scrolling inside the list), **×** hides it until it changes.
- **iPad and iPhone**: Safari greyed out `.fmide` files in every app's Open box (it doesn't know the type); there the boxes now take any file, which the apps check as always (`src/shared/file-picker.js`).

## ExcelExporter reads fmIDE's model
- **Open ExcelExporter** in fmIDE now sends the model you have open: ExcelExporter shows it straight away, with no file to save and load. **File → ↻ From fmIDE** in ExcelExporter, or Open ExcelExporter again, loads it as it is now. The Excel layouts your canvas templates carry go along. Opened on its own, ExcelExporter is unchanged.
- The tutorial *From fmIDE to Excel* is a step shorter (no Save System).

## fmGraph: tutorials (step 15, phase G6)
- **Four tutorials** in fmGraph — Sliders and bars, Charts, Trace and compare, Scenarios — at the top of Help and from the first screen (🎓 Learn with a tutorial). Each practises on a copy of the sample model, keeps nothing, and puts your own model back at the end.

## fmGraph: the scenario waterfall (step 15, scenarios S2)
- **Scenario waterfall**, a third kind of chart: for each output chosen, in one period, from the model's own number through each scenario (each step the change from the one before) to the last; one small waterfall per output. It follows the scenarios as they change.
- **File format**: fmGraph board file 4 (the new chart); a template's board never holds one and stays 2.

## fmGraph: named scenarios (step 15, scenarios S1)
- **The Scenarios panel**: + Save as scenario keeps where the sliders are (sc01, sc02… or your own name); ▶ switches to one, A compares with it (as Pin as A), ⟳ updates it, ↑ ↓ order them, × deletes. Kept with the boards, in fmIDE's document too; changes can be undone.
- **File format**: fmGraph board file 3 (`scenarios`, in a file of all boards); the template form stays 2. Older files import as before; an older fmGraph asks first and ignores the scenarios.

## Try a library template in fmGraph (step 15, phase G5c)
- **📈 Try in fmGraph** in fmIDE's Browse Library, beside a canvas or system template that carries an fmGraph board: fmGraph shows the template with its board, in a try mode that keeps nothing and sends nothing back; nothing is added to your library or document.
- The library's list (`/library/index.json`) marks such items `board: true`; its version is unchanged.

## fmGraph uses templates' boards (step 15, phase G5b)
- **A model with no boards of its own starts with its templates' boards** (a canvas template's on each canvas made from it, in the version it came from; a system template's when it all fits). **Boards ▾ → Add boards from templates…** adds them any time.
- **Boards ▾ → Attach to template…** (fmGraph opened from fmIDE) sends boards to fmIDE, which asks before attaching them — for a system template, which one.

## Templates carry fmGraph boards (step 15, phase G5a)
- **fmGraph: Boards ▾ → Export for a template…** saves the boards for a canvas template (just its canvas) or a system template (the whole model), naming rectangles by name.
- **fmIDE: 📈 Attach fmGraph board…** in the Templates window, on canvas and system templates; the board goes with the template in documents, new versions and library packs, and the pack checker checks it against the template.
- **File formats**: templates file 10, workspace (`.fmide`) 12, library pack 4, fmGraph board file 2. Older files open as before; an older fmIDE or fmGraph asks before opening the new ones.

## fmGraph: compare two what-ifs, gliding bars (step 15, phase G4b)
- **📌 Pin as A**: the dashed outlines, difference labels and Biggest movers compare with where the sliders were when pinned, on every board, until Unpin; **⇄ Swap** flips between A and now. Never saved.
- **Bars glide** to their new values when they change — not while a slider is dragged, and never with the device's reduced-motion setting.

## fmGraph: Trace and Biggest movers (step 15, phase G4a)
- **Trace**: 🔍 on a bar or chart lights the sliders that reach it and shows, in words, the way each gets there, plus the inputs that reach it with no slider yet (+ Slider). 🔍 again, × or Esc stops it.
- **Biggest movers**: the rectangles the sliders change most in the whole model, against the model's own numbers, biggest change in % first, with + Bar.

## fmGraph boards in documents (step 15, phase G3b)
- **Boards are kept in the `.fmide` document**: with fmGraph opened from fmIDE, each change to the boards goes back to fmIDE, the document shows unsaved changes, and Save keeps the boards with the model. Opening the document later (in fmIDE, then Open fmGraph, or in fmGraph directly) brings them back, ahead of the boards the browser kept.
- **File format**: workspace (`.fmide`) version 11 may carry `graphBoards`; older documents open as before. ExcelExporter ignores the boards.

## fmGraph boards (step 15, phase G3a)
- **Several boards per model, as tabs**: + Board, rename, duplicate, delete (asked). Each has its own bars, charts and sliders.
- **Arranging**: drag a bar, chart or slider by its handle (⠿) — mouse, finger or the arrow keys — and make bars and charts wide or narrow (⇔), in a two-column grid.
- **Colours** for bars, a chart's rectangles (click the key) and waterfall steps.
- Fixed: a colour chosen for a bar or a waterfall step was kept but not shown (the page's usual colour painted over it).
- **Undo / Redo** (↶ ↷, Ctrl+Z / Ctrl+Y) for every change to the boards; moving a slider is not one.
- **The board file** (`fmIDE-graph-board` 1): Boards ▾ → Export this board / Export all boards / Import boards…, or drop a board file on the page; widgets on rectangles the model doesn't have are left out and counted. Boards kept by the earlier fmGraph still open.

## fmGraph charts (step 15, phase G2)
- **+ Chart** adds a chart built from your own rectangles, of two kinds. **Columns**: groups of rectangles stacked into one column per period, side by side (a plain, stacked or balance-sheet chart), with an optional check marking each period ✓ when the groups' totals agree or ✗ with the gap. **Waterfall**: start, add, subtract and total steps in one period (an income statement, a cash bridge), each total checked against the steps before it.
- Charts move with the sliders like bars (dashed outlines of the model's values, lit up when a slider reaches them), mark values that can't be worked out, and warn when they mix units. Edit a chart's groups, rectangles and steps in **Edit chart**. The sample model has a small balance sheet and both kinds of chart. No file format changed.

## fmGraph (step 15, phase G1)
- **A new app, fmGraph** (`apps/fmGraph.html`, open source like fmIDE): **bars** show a rectangle's value in each period you choose (all, one, or a range); **sliders** change an input rectangle, setting its number or changing it by a percentage, in the periods you choose. Moving a slider moves every bar that depends on that input; the bars it reaches light up; a dashed outline shows the model's own value and a label the difference. Errors show as marked bars with the reason.
- **Open fmGraph** in fmIDE (File tab, App group; a customised ribbon gets it once) opens fmGraph with the model you have open, without saving a file; **↻ From fmIDE** shows it again after a change. fmGraph also opens `.fmide` documents and system or workspace files (a button, or dropped anywhere), and has a sample model.
- fmGraph never changes the model; **Reset** and **Reset all** put the numbers back. The bars and sliders are remembered for each model in the browser (not the sliders' positions). On a model too slow to work out on every move, grabbing a slider works out each of its steps ahead. It has its own Help and What's new, works offline and on a tablet, and is part of the published site. No file format changed.

## ExcelExporter's new look (step 14)
- **Menus for every file and reset.** The top bar has two menus: **File** (Open Model…, Load Sample Model, Paste JSON…, Start Over) and **Layout** (Import / Export Mapping, Import / Export Module Layouts, Excel Style…, Reset Mapping to Defaults…). The items for this model's layout are off until a model is loaded. The menus work by mouse, keyboard (↓, ↑, Home, End, ← →, Esc) and finger.
- **⬇ Generate .xlsx is always in the top bar**, beside ⚙ Settings and ❓ Help; the loaded model's name shows beside ExcelExporter's.
- **⚙ Settings** holds this model's workbook settings (period labels, fallback number format, file name) and your own Excel style (with its Import, Export and Reset), on two tabs.
- **A welcome screen** before a model is loaded; afterwards a file dropped anywhere on the page opens. Paste JSON… opens its own window.
- **Tabs beside rows:** the Tabs and Inputs & scenarios panels sit on the left, the rows on the right (stacked when the page is narrow, or Help is open on a tablet). A tab's row count takes you to its rows. The rows open in the **Tree**; By Excel Tab and By Canvas are a click away.
- **Less text:** the long explanations moved into Help and tooltips; the Excel style's role descriptions are tooltips; "Known limitations" is part of the help on blocks. Messages can be dismissed with ×.
- The separate **Custom / Label Rows** table is gone: label rows are edited where they sit, in the Tree or By Excel Tab (**+ Label Row** from By Canvas switches to the Tree). Nothing about the workbook, the files or what is saved in the browser changed.

## Pinch to zoom (step 13, phase 13b)
- **Two fingers on the canvas zoom it on a tablet**, around the point between them, from 25% to 200%; moving both fingers together moves the canvas. One finger scrolls, drags and opens menus as before.
- A drag the first finger had begun is cancelled when the second finger lands: the box goes back and no undo step is left. A pinch ending within 5% of 100% settles at 100%. Each canvas keeps its own zoom, as with the mouse; macros never record it. No file format changed.

## Zoom (step 13, phase 13a)
- **The canvas zooms from 25% to 200%:** Ctrl (Cmd on a Mac) + the mouse wheel, or a trackpad's pinch, around the pointer — a plain wheel still scrolls; **Ctrl + = / − / 0** zoom in, out and back to 100%.
- **A zoom control** at the bottom-right of the canvas (− 100% +); the percentage opens a menu with every level, **Fit the model** and **Fit the selection**. The same commands are in **View → Zoom** and the Command Launcher; a customised ribbon gets the group once.
- **Everything works at any zoom:** moving and resizing boxes, aliases by Alt-drag, drawing arrows, the selection box, snapping (the same distance on screen), new boxes placed in view, and pickers that stay readable.
- **Each canvas keeps its own zoom**, in your own settings: never in a document or model file, never taken from someone else's file, never recorded in a macro. A model you open starts at 100%; undo leaves the zoom alone; a tutorial starts at 100% and gives your zoom back.
- The welcome card now sits just above the zoom control. No file format changed.

## What's new on the website
- The What's new pages are on the published site too: `/help/whats-new/` for fmIDE and `/help/excel/whats-new/` for ExcelExporter, a list of every update and a page each, linked from the help index. Plain pages with no JavaScript, made from the same text as the apps, like the other help pages.

## What's new, inside Help
- **The Help panel opens with What's new** (fmIDE and ExcelExporter): the newest updates, and **Every update** for the whole list, newest first. Each update has its own page: what changed, why, how to use it, and a link to the full guide; a command named there is a button that runs it.
- Updates you haven't seen are marked **New**, and ❓ carries a small dot until you have opened the list. The search box finds updates too. In fmIDE, **View → What's New** (also in the Command Launcher) opens the list.
- Each app shows its own updates; changes only developers see are left out.

## A wider Help panel
- **⤢** at the top of the Help panel (fmIDE and ExcelExporter) widens it to a reading view, two thirds of the window, with larger text; **⤡** brings it back.
- Or drag the panel's **left edge** to any width — by mouse or finger. A double-click on the edge goes back to the usual width.
- Help remembers the width. The canvas, or ExcelExporter's page, stays beside it.

## ExcelExporter's help explains what it remembers
- A new help topic, **What is remembered, and which layout wins**: the three things kept in the browser (each model's layout, each module's layout, the Excel style), that Start Over keeps them all, and the order a layout is taken from when a file loads (the model's saved layout, then your module layout, then the template's attached layout, then the automatic sort). It also says how Export Mapping JSON and Export Module Layouts differ.
- A new topic, **A template's attached layout**: how to attach a module's layout in fmIDE, where it travels, and exactly when ExcelExporter uses it.
- **How the workbook looks** now lists which format wins, for the cell's look and for its number format.

## Snap to equal spacing (step 12, phase 12a)
- While you drag a box, it snaps where it is evenly spaced with the boxes in its row (or column): after two boxes side by side, with the same gap, before them, or halfway between them. Pink bars mark the equal gaps while it snaps. It works with lining up as before: whichever is nearer wins, and a box can be evenly spaced across and lined up down at once.
- Hold **Alt** after you start dragging to move a box freely, without any snapping. (Alt before pressing still makes an alias, which snaps like any drag.)

## Add many rectangles at once (step 12, phase 12b)
- **Add Many Rectangles…** (Home → Insert, Insert → Nodes) opens a window with a row per rectangle: type a name and press Enter for the next (value and unit are optional), or paste a list — one name per line, or columns copied from Excel. Choose a column, a row or a grid and the gap between them; they are added in one step, where they overlap nothing, and selected so you can drag them into place. A name already on the canvas is marked, but still allowed.
- **Ctrl+Enter** (Cmd+Enter on a Mac) while typing in a rectangle saves it and starts a new one just below, with the same gap as the one above it, so a list can be typed straight down the canvas.
- For macros and scripts, `fm.createRects` adds many rectangles in one step.

## Faster calculation on long timelines
- Each period is now worked out once. Before, a period that reads an earlier one (through a period shift) worked out every earlier period again, so the time grew with the square of the number of periods. On a large model (1,865 rectangles and operators) fmIDE's calculation takes 0.19 s instead of 1.3 s at 24 periods, and 0.76 s instead of 19.5 s at 60. ExcelExporter's check before download gets faster too.
- Results are unchanged, except in a model with a loop (a circular reference): there a period shift now always shows the value shown for the period it reads.

## The 📈 chart shows every period
- The chart that draws an input's values across periods (📈 on a rectangle) now shows every period at once, however many there are, so a curve can be drawn from the first period to the last without scrolling. With many periods the numbers along the bottom thin out (every 2nd, 5th, 10th…), the dots get smaller and the values above them are left out; the boxes below the chart still show each value.
- Its window can be resized from its bottom-right corner, and the chart grows or shrinks with it. The size is remembered (a double-click on the corner puts it back), like the Templates window's.

## choose: a scenario switch (step 7, phase E2b)
- **choose** gives the choice its index picks, like Excel's CHOOSE: an index of 2 gives choice 2 (2.7 counts as 2). It suits a scenario switch — 1 base, 2 upside, 3 downside. Only the choice picked is worked out, so an error, or last period's value in period 1, in a choice not picked doesn't matter. An index below 1 or past the last choice shows "?" (Excel's #VALUE!).
- On the canvas it shows an **index** dot and a dot per choice, always with one empty choice at the end: drop an arrow on the dot you mean, or on the box for the next empty one. It is in the palette, the Command Launcher (Insert Operator choose, command 30) and Insert → Excel Functions; a customised ribbon gets it once. Changing an operator into choose makes its arrows the index and the choices, left to right. Functions can use `CHOOSE(i, a, b, …)`.
- The choices' unit, when they share one, is the result's.
- File formats: system 9, module 7, workspace 10, templates file 9, so an older fmIDE or ExcelExporter asks before opening a file that may use it. Older files open unchanged.

## Five more Excel functions as operators (step 7, phase E2a)
- **ln**, **exp**, **sqrt**, **int** and **trunc** calculate the same in fmIDE and Excel (LN, EXP, SQRT, INT, TRUNC). Each takes one input. The log of 0 or less, the square root of a negative number and e to a power too large show "?" (Excel's #NUM!). **int** rounds down (−2.5 gives −3); **trunc** cuts the fraction off (−2.5 gives −2; for digits, use rounddown). The results of ln, exp and sqrt have no unit; int and trunc keep their input's.
- They are in the palette, the Command Launcher (Insert Operator ln … trunc, commands 25–29) and on the ribbon's Insert → Excel Functions; a customised ribbon gets them once. Functions can use them too: `LN(x)`, `EXP(x)`, `SQRT(x)`, `INT(x)`, `TRUNC(x)`.
- File formats: system 8, module 6, workspace 9, templates file 8, so an older fmIDE or ExcelExporter asks before opening a file that may use them. Older files open unchanged.

## Block instances remember their Excel layout (step 11, phase 11d)
- **Arrange a block's instance tab once.** For a block added from a template in fmIDE, ExcelExporter remembers how you arranged an instance tab — row order, labels, blank and label rows, Include / Constant, formats and indents — and every model with that block starts its instance tabs that way, the first time it is laid out. Vertical blocks match their rows by vintage, Total and shared row; extra vintages go after the last one.
- **"Lay out the other instances like this"**, on an instance tab in the Tabs panel, gives the block's other instances in the model the same layout (their tab names are kept) — for any block, from a template or not.
- Forget on an instance tab forgets only the instances' layout. The layout travels with a template's attached Excel layout too.
- File format: module layouts file 2 (adds `instance`); version 1 files open unchanged, and fmIDE's Attach Excel layout… reads both.

## ExcelExporter uses a template's Excel layout (step 11, phase 11c-2)
- Load a `.fmide` document (or workspace) in ExcelExporter: a module whose template has an Excel layout attached — yours, or one that came in a library pack — is laid out with it, the first time the model is laid out here. The tab says "layout from the template".
- Your own remembered layout for a module always wins; change a tab laid out from the template and it becomes your own.
- A system file (Save System) carries no templates, so nothing changes for it. No file format changed.

## A template carries its Excel layout (step 11, phase 11c-1)
- In fmIDE's Templates window, a canvas template can have its **Excel layout attached**: **📎 Attach Excel layout…** takes it from a file ExcelExporter's Export Module Layouts saved; **Remove** takes it off. fmIDE only carries it — it never reads or changes it.
- It goes wherever the template goes: your documents, templates files, the next version you save, and **library packs you share**. Opening a pack shows which templates have one ("📎 Excel layout"), and if you already have the template without it, the pack offers just the layout.
- The library's checker checks attachments too, and no longer asks for version 2 packs to be saved again.
- ExcelExporter using the attached layout comes in the next phase (11c-2).
- File formats: templates file 7, workspace 8, library pack 3; older files open unchanged.

## Modules remember their Excel layout (step 11, phase 11b)
- **Arrange a module's tab once.** When you change the tab of a module — a canvas you added from a template in fmIDE, recipes included — ExcelExporter remembers its layout: the tab's name, the order of its rows, labels, blank and label rows, Include / Constant, formats and indents.
- **Every model with that module starts with it**, the first time it is laid out here (or after Reset Mapping to Defaults). Rows are matched by rectangle name; rectangles the layout doesn't know go where the automatic sort puts them. A model you have already arranged keeps its own layout.
- The Tabs panel marks a module's tab 🧩, with **Forget**; **Export Module Layouts** / **Import Module Layouts** move them to another computer.
- fmIDE and its files don't change. New ExcelExporter file: `fmIDE-excel-module-layouts` 1.

## The Excel look belongs to ExcelExporter (step 11, phase 11a)
- **ExcelExporter has your own Excel style** (section 2): for each of the seven roles — Inputs, Calculations, Links, Headers, Section Headers, Labels, Notes — pick the fill, font colour, bold, font size (blank uses Excel's default) and border (style, colour, which sides). It is kept in the browser and used for every model you load, whoever made it. **Export Excel Style** / **Import Excel Style** move it to another computer; **Reset to Defaults** brings back the built-in look.
- **fmIDE's formats are the canvas look.** The Formats manager keeps the two canvas roles, Inputs and Calculations; the five Excel-only roles are gone from it. The rectangle format window no longer has "Use this fill, font colour & border in Excel too", "Excel border sides" or "Use Excel's default font size".
- **Only number formats go from fmIDE to Excel**: a rectangle's own, or its Inputs / Calculations format. A rectangle's canvas colours, bold and size stay on the canvas; to highlight a row in Excel, use 🎨 on that row in ExcelExporter's Tree view (its **Reset to the Excel style** takes it off).
- **Older files still open.** Their Excel-only roles and settings are dropped as they are read; everything else — the calculation, the canvas look, templates, functions, number formats — comes through unchanged. A workbook from an older file uses your Excel style, not the file's old settings.
- In the default Excel style, input cells use Excel's default font size (before, the canvas's 14 was carried across as 14 pt).
- File formats: system 7, workspace 7, module 5 and format presets 2 (no Excel-only settings); new `fmIDE-excel-style` 1. An older fmIDE or ExcelExporter asks before opening the new versions.
- Fix found along the way: a number format read from a file could hold a huge number of decimals, which could freeze ExcelExporter while writing the workbook; decimals are now kept to 0–10 and the currency symbol to a short text.

## Help pages on the site (step 10, phase H4a)
- The published site has **help pages at `/help`**: every fmIDE help topic, grouped as in the Help panel, each tutorial written out step by step, and every topic on one page (to search with Ctrl+F, or print). ExcelExporter's help is at `/help/excel/`.
- They are made from the same text as the apps' Help panels, so they can't drift apart. Where a guide names a command, the page says where it is on the ribbon, for example **▭ Add Rectangle (Home tab)**.
- Plain pages with no JavaScript, under their own strict security policy, like the library's catalogue. They are not part of the app's offline copy, since the apps carry their own help.
- fmIDE's help text is shared under CC BY 4.0; ExcelExporter's stays ExcelExporter's, and its pages say so.
- No file format changed.

## Four more tutorials (step 10, phase H3b)
- **Blocks: build once, use many times**, **Templates: save a canvas and reuse it**, **Your own functions** and **From fmIDE to Excel** join the first two, in the Help panel's Tutorials group and the Command Launcher.
- Some tutorials start from a small ready-made model.
- **Your library is looked after:** a template or function a tutorial saves is taken back out when you finish, unless you tick **Keep what I saved in my library** on the last step (exiting early always takes it out).
- The To Excel tutorial downloads the practice model, opens ExcelExporter and says what to do there.
- No file format changed.

## Tutorials and a welcome card (step 10, phase H3a)
- **Guided tutorials:** *Your first model* (price × quantity = revenue) and *Time: periods and last period* (a balance carried forward over five periods). A card in the corner shows one step at a time, a pulsing ring shows what to press, and each step moves on by itself once you have done it. Start them from the top of the Help panel (F1) or the Command Launcher.
- **Your work is never touched:** a tutorial runs on a practice canvas. Your model, undo history and document are set aside and come back exactly as they were when you finish or exit, and autosave pauses meanwhile, so even a crash brings back your own work. Save, Open and the like are refused while practising; the last step offers **Download what I built**.
- **Welcome card** on the very first start, in the corner over the sample model: take the 5-minute tour, explore the sample, start blank, or open Help. It blocks nothing; bring it back from the Help panel.
- **Fix:** a rectangle's 🕒 button sat under its resize corner, so clicking it could start a resize instead. It now sits on the bottom edge, just left of the corner.
- No file format changed.

## Help where you are (step 10, phase H2)
- **Ribbon buttons have a proper tip:** pause over a button to see its name, shortcut and what it does (even when it is greyed out, with why), and **Learn more** for the full guide; pressing **F1** while the tip shows opens that guide.
- **Every window has a ?** in its top-right corner (Templates, Functions, Format Presets, Periods, the Macro Builder and the others): it opens that window's guide in the Help panel beside it, with the window still open.
- **On a tablet**, holding a box offers **Help** for that kind of box.
- **ExcelExporter has a Help panel too**, with 14 plain-English guides (loading a model, tabs, rows, the Tree View, blocks, the Inputs tab, scenarios, formatting, the "differs from fmIDE" list, generating): **❓ Help** at the top right, **F1**, or the **?** beside each panel's heading. The page narrows beside it.
- The panel is now one piece of code shared by both apps. No file format changed.

## Help inside fmIDE (step 10, phase H1)
- **Press F1** (or ❓ at the top right, or **View → Help**) for the new **Help panel**: about 30 plain-English guides to every part of fmIDE — your first model, operators, arrows, periods and period shifts, blocks, plugs and sockets, templates and recipes, functions, library packs, files, formats, going to Excel, shortcuts, macros and touch — grouped, with a search box. It sits beside the canvas rather than over it, so you can follow the steps while you work, and shortcuts keep working. A command named in a guide is a button that runs it; searching also lists matching commands, each with ▶ to run it.
- **Every ribbon button says what it does:** pointing at one shows its name, its shortcut and one plain sentence.
- **The Command Launcher (Ctrl/Cmd+K) finds help topics** as well as commands.
- A ribbon you customised gets the new Help group once, at the end of the View tab; ❓ is always there.
- Works offline and in the single file; nothing is fetched. No file format changed.

## ExcelExporter: ← Back to fmIDE
- **ExcelExporter has a "← Back to fmIDE" button** at the top left. On a computer, where ExcelExporter opens in its own window, it closes that window, which shows fmIDE again as you left it; if a model is loaded it asks first (your layout is kept; the file is loaded again next time). With fmIDE added to an iPad's home screen, where ExcelExporter takes fmIDE's place, it goes back to fmIDE, as swiping in from the left edge does. Opened on its own, it opens fmIDE.
- **Fix:** Open ExcelExporter while ExcelExporter's window is already open brings that window to the front; it used to load it again, losing the model loaded there.
- No file format changed.

## Paste into free space; a recipe skips parts already built
- **Paste** puts the copied nodes, keeping their layout, in the nearest free space next to where they were, so pasting again and again no longer piles copies on top of each other or of the original.
- **Recipes:** a part whose template is already in the model (built by another recipe, or added by you), or that comes twice in one recipe, shows **Skip — already here as canvas “…”** in the Templates window, ticked. Build then uses that canvas (plugs and sockets connect to it by name) instead of adding a duplicate, and says what it skipped. Untick it to add the part again.
- `fm.insertTemplate` gains `skip` (part numbers not to build) and `skipExisting`; without them it behaves as before, so scripts and recorded macros don't change.

## ExcelExporter: inputs read from another tab come straight from the Inputs tab
- With the Inputs tab, a formula that reads an input from **another tab** (through an alias, a plug, a block port or a period shift) now points at the input's cell on the **Inputs tab**, where its numbers live, not at the input's own row (which only links to the Inputs tab). Example: Inventory's "Days in a period" is now `='Inputs'!E15`, not `='Days in a Period'!E4`.
- On the input's own tab, formulas still read its row there. The values don't change.

## Touch, third part: the screen (step 9, phase 9c)
- **fmIDE fits a tablet's screen.** It used to be drawn 980 pixels wide and shrunk on a tablet held upright; now it uses the screen's own width, like ExcelExporter. A double-tap never zooms the page, and two fingers on the canvas don't zoom it (zoom is a later step); elsewhere two fingers still zoom the page.
- **The ribbon by finger:** arrows at its ends show there is more to swipe to (tap one to scroll); on a touchscreen its buttons are taller. In a window under 900 pixels wide the command search shrinks to its 🔎, so the top row (and the collapse button) fits.
- **Typing on a tablet:** text boxes are large enough that the browser doesn't zoom in on them, and dialogs and the text being typed stay above the on-screen keyboard.
- **ExcelExporter's Tree view by touch:** press and hold a row for its menu, which also offers **Add to / Remove from selection** and **Select from the last row to here** (what Ctrl- and Shift-click do); double-tap a row to rename it.
- The mouse works exactly as before. No file format changed.

## Resizable windows and the Templates tree
- **Resize the large windows** from their bottom-right corner: Templates, Functions, Format Presets, Browse Library, the Library pack preview, the Macro Builder and Customize Ribbon. Each keeps the size you give it (in your own settings, like the ribbon; never taken from someone else's file, and never larger than the screen); a double-click on the corner puts it back to its own size. Lists and previews grow with the window.
- **Browse Library** and **Templates** open larger than before, so their text is easier to read.
- **The Templates list is a tree**: each group opens and closes (▾ / ▸, with how many templates it holds), and stays as you left it. Search still finds every template, whatever group is closed; ↑ ↓ and Enter work as before.
- No file format changed (the sizes and closed groups are part of the UI settings saved with your workspace).

## New nodes never land on others; the Macro Builder moves on; ExcelExporter starts in formula order
- **fmIDE: new nodes go into free space.** Add Rectangle, Add Operator, Add Period Shift, the Alias, Block and Function pickers, and `fm.create…` without coordinates put the new node near the middle of the view, in the nearest spot where it overlaps nothing. Duplicate and aliases made with the default offset move together to free space, keeping their layout. The automatic aliases a socket gets from other canvases no longer pile on top of each other or of other nodes. Coordinates given explicitly (in a macro or a script) are kept exactly, so recorded macros replay as before.
- **Macro Builder: "▶ Run selected step" selects the next step** (after what is inside a group, repeat or for-each), so pressing it again steps through the macro; on the last step it says so.
- **ExcelExporter: a new layout starts sorted** by calculation order, inputs first, formula order within each group (as "Apply sort" with those choices would); a saved layout keeps its order.
- **Fix (ExcelExporter):** sorting by calculation order or A→Z could split a vertical block's Vintage 1…N and Total rows apart; they now stay together in vintage order.
- **Fix (ExcelExporter):** double-clicking a Tree View row to rename it could miss when the selection bar appearing pushed the list down under the second click; the row just clicked is now renamed.
- No file format changed.

## Touch, second part (step 9, phase 9b)
- **Press and hold a node** (about half a second, finger still) for a menu: **Draw arrow from here** (then tap the node, or its input dot, the arrow goes to), **Make alias**, **Duplicate**, **Add to / Remove from selection**, **Edit…** (what a double-click does), **Properties…** (the 🎨 format window), **Delete**. With the node in a selection, it acts on the whole selection. The menu also shows what hovering would: a calculation error, or the plugs feeding a "⚡ ×N" socket.
- **Press and hold on empty canvas, then drag,** to select with a box. A quick swipe still scrolls.
- **Double-tap** does what a double-click does, everywhere in fmIDE (edit a rectangle, the operator picker, rename a canvas tab…).
- **The canvas tab strip scrolls with a swipe**; to move a tab, press and hold it, then drag. A finger can also scroll the text of a node being edited.
- **Larger invisible touch areas** for the dots, the resize corner and the node buttons when you use a finger; nothing looks different, and the mouse doesn't get them.
- The mouse works exactly as before. No file format changed.

## ExcelExporter: a row's own format, indent, and a full right-click menu in the Tree View
- **🎨 on every row**, not just custom rows: give a row its own fill, font colour, bold, border and number format in Excel, over what fmIDE's format roles give it. With several rows selected, a change applies to all of them. **Reset to fmIDE's format** takes it off.
- **Indent**: **Alt+Shift+→ / ←** (or Indent / Outdent in the selection bar and the menu) indents the selected rows' labels in Excel, like Excel's Increase Indent (Alt+H+6), up to 15 steps.
- **Right-click** on rows now has every command of the selection bar — Move Up/Down/Top/Bottom, Include/Exclude, Mark/Unmark Constant, Add/Remove Scenarios, Indent, Format, Reset, Move to another tab — so there is no need to scroll back up to the bar.
- The mapping file is version 2 (a row may carry its own format and indent); version 1 files open unchanged, and an older ExcelExporter asks before opening a version 2 file. Formats and indents from a file are checked: colours must be real colours, numbers are bounded.

## Touch, first part (step 9, phase 9a)
- **On a touchscreen, a finger now works on the canvas:** move nodes (several at once when they are selected), draw an arrow from a node's dot onto another node, resize a node by its corner, drag a canvas tab to reorder, and draw in the curve editor (📈). A pen works the same way. The page no longer scrolls while your finger is on a node, a tab or the curve.
- One finger on empty canvas still scrolls it, and a tap there still clears the selection.
- The mouse works exactly as before. What still needs a mouse or keyboard (right-drag, Alt-drag, Ctrl-drag, adding to a selection, the selection box) comes to touch in the next phase.
- No file format changed.

## ExcelExporter: tidier formulas and new defaults
- **Brackets only where Excel needs them.** A formula like `=(F4*(1-F5))` is now written `=F4*(1-F5)`. Brackets stay where Excel's order of operations needs them, and around the right-hand side of an equal level (`A1-(B1-C1)`, `A1+(B1+C1)`), so Excel adds in the same order as fmIDE. The values don't change; the agreement tests check this.
- **Links before Inputs.** A rectangle that only pulls a value from another sheet, through a plug or an alias, used to be written `=(Sales!E7)` and coloured as a Calculation. It is now written `=Sales!E7` and gets the **Links** format.
- **New defaults for a new layout** (a saved layout keeps your settings):
  - "Enforce Input / Calc / Output sections" is off.
  - "Order within group" is formula order.
  - The group headers on the gathered Inputs tab show the period labels.
- No file format changed.

## Taking down the library's last pack
- **Fix:** when every pack in the community library has been taken down, the site's build stopped with an error (the library has no `packs/` folder then), so the removal could not be published. It now publishes an empty catalogue, and Browse Library says the library has no packs yet.

## Browsing the library inside fmIDE (step 8, phase 8d)
- **File → Browse Library…** (on the published site) lists the community library's packs: search, filter by tag or by what a pack holds, sort, and see a pack's items, licence and credit, with the items you already have marked. **Preview and add…** opens the usual Open Library Pack preview; nothing is added without it.
- Every pack is checked against the catalogue's list — exact size and SHA-256 fingerprint, and its id — before it is read; list entries that fail fmIDE's checks are left out and counted; everything is shown as plain text.
- fmIDE reads only from its own site, and only when you browse; nothing is sent. The single file (`apps/fmIDE.html`) makes no network request at all: there the command says where the library is. Offline, the library says it can't be reached; nothing of it is stored.
- `window.fm`: `listLibrary`, `previewLibraryPackFromLibrary`, `addFromLibrary` (they answer later, so they can't be used in macros).
- The site's build now reads its own `index.json` the way fmIDE does, and stops if any pack would be left out. No file format of the apps changed; the security policy didn't change.

## The library's catalogue (step 8, phase 8c-3)
- The published site has a **catalogue of the community library** at `/library`: every approved pack, with a page each listing its templates, recipes and functions (plugs and sockets, formulas), a download of the pack, the credit CC BY 4.0 asks for, and a "Report this pack" link. Plain pages with no JavaScript, under their own strict security policy; everything from a pack is shown as plain text.
- The library repository is a git submodule of fmIDE, `library/`, pinned to one commit; moving the pointer publishes new packs. The build checks every pack again and publishes nothing if one fails.
- A new pack never makes fmIDE say "a new version is ready": the catalogue is not part of the app's offline copy or its version. `/library/index.json` lists the packs for browsing inside fmIDE later.
- No app changed; no file format of the apps changed.

## The community library is set up (step 8, phase 8c-2, part 2)
- The library repository `fmide-library` (private for now) has its README, draft submission terms, licences, records, pull-request and report templates, and a check that runs fmIDE's pack checker on every pull request and posts its report. The first pack (the owner's) went through it.
- **Fix:** the checker now refuses a library pack placed outside the library's `packs/` folder. Before, it passed one with only a warning, without checking it as a pack.

## The library's rules (step 8, phase 8c-2, part 1)
- **`tools/check-pack.js --library`** checks the whole community library, and what a pull request changes in it: only a family's owner (the GitHub account of its first pack) adds versions; someone else's version is shared again only as an exact copy with its origin; pack and version ids are never used again, even after a takedown; the author name matches the submitting account; approved packs are never edited and the library's records are only ever added to. `--write-records` adds the records a new pack needs; `--markdown` gives the report for a pull request, with every text from a pack kept where it can't render.
- No app changed; no file format of the apps changed. The library's own record files are described in `docs/file-formats.md`.

## The library's pack checker (step 8, phase 8c-1)
- **`tools/check-pack.js`** (`npm run check-pack -- FILE`) checks a library pack before it joins the community library: the file (at most 5 MB), the details and licence, every template, recipe and function, and characters that hide or reverse text. It reads packs with fmIDE's own code and is stricter: anything fmIDE would quietly leave out or tidy is an error. It prints a report (or JSON) and fails with exit code 1.
- fmIDE's file reader moved into shared code (`src/shared/fmide-files.js`) so the checker can use it; fmIDE reads every file exactly as before. No file format changed.

## Where items came from (step 8, phase 8b)
- Templates and functions added from a library pack now remember the pack and its author. The **Templates window** and the **Functions manager** show "From the library pack "…" by … · CC BY 4.0", and which versions of a template came from where; **Update this canvas** says where the new version came from.
- **The family rule:** when a pack would add a version to a template or function that came from another author — or that you made yourself — the preview says so in red and leaves it unticked. Authors are compared by the pack's author, not by what its items claim.
- Sharing someone's item again keeps their name on it (the credit CC BY 4.0 asks for); a new version you save is yours.
- **Files:** templates version 6, workspace 6, functions 2, library pack 2. Older files open as before; an older fmIDE or ExcelExporter asks before opening a newer one. Models (systems, modules) are unchanged and never carry the record.

## Library packs: sharing templates, recipes and functions (step 8, phase 8a)
- **File → Save as Library Pack…** writes one file of templates, recipes and functions to share, with a title, author, description, tags and the licence (CC BY 4.0). A recipe takes its parts along and a function the functions it calls.
- **File → Open Library Pack…** shows who made a pack and its licence, and what each item would do to your library (new, already there, a new version of one of yours, or a name you already use) before anything is added; untick what you don't want. Nothing of yours is replaced. A pack without an author or with another licence is refused.
- New file kind `fmIDE-library-pack` version 1. No other file format changed.
- **Fix: files nested very deeply or very large.** Opening a file nested thousands of levels deep stopped both apps' readers with no message (a stack overflow). Every file opened is now refused, with a message, when it is over 50 MB, nested more than 100 levels or holds more than 5 million values — far beyond any real model. The autosave is never refused.

## New operators, part 2: on the canvas (phase E1b)
- The new operators are in the palette, the operator picker, the Command Launcher (Insert Operator period, if, =, ≠, and, or, not, round, roundup, rounddown) and on the ribbon: Insert → Compare has = and ≠, Insert → Excel Functions the others. A ribbon you customised gets them once, in the groups where you keep the comparisons and the Excel functions.
- **if** and **round** (and roundup, rounddown) show a labelled dot for each input — condition, then, else; value, digits. Drop an arrow on the dot you mean, or on the box for the first input without one. The period number takes no arrows in.
- Changing an operator into if or round gives its arrows the inputs left to right; changing it back takes them away (one undo).
- The existing Insert Operator commands keep their numbers, so your shortcuts and macros still work.

## New operators, part 1: the calculation (phase E1a)
- **New operators**, calculated alike in fmIDE and in Excel: the **period number** (1, 2, 3… — in Excel the sheet's "Period #" cell), **if** (condition, then, else; only the branch taken is calculated), **=** and **≠**, **and**, **or**, **not**, and **round**, **roundup**, **rounddown** (value, digits; like Excel, `round(2.675, 2)` is 2.68). Functions can use them too: `PERIOD()`, `IF`, `AND`, `OR`, `NOT`, `ROUND`, `ROUNDUP`, `ROUNDDOWN`, `=` and `<>`.
- For now they can be used through files and `window.fm` (`fm.createOperator`, and `fm.connect` taking an if's or round's input by name). Placing and wiring them on the canvas comes in phase E1b; the palette keeps its 15 operators until then.
- A corkscrew can now be written `if(period = 1, Opening, previous Closing)`: the branch not taken may reach before the first period.
- **Files:** system version 6, module 4, workspace 5, templates 5. Older files open as before; an older fmIDE or ExcelExporter asks before opening a newer file.
- **Changed:** an operator fmIDE doesn't know (only a hand-edited file has one) now shows "?" and `#N/A`; before, it passed its first input through. Comparisons now treat numbers that differ only in their last few binary digits as equal, as Excel does (`0.1 + 0.2 = 0.3`).
- **Fix (from phase D3):** a function whose own IFERROR catches a period before the first, feeding a rectangle directly, could show a different number in Excel than in fmIDE. Both now follow the function's formula.

## Fix: nested function calls calculated slowly
- A function that uses its input several times, nested inside others of the same kind, took four times as long for each level: seconds at 11 levels, hours at the 16 allowed, so such a file could make fmIDE (and ExcelExporter's unit column) stop responding. The same call written several times in one formula is now worked out once; 16 levels calculate at once. Values and units are unchanged.

## Function plugins, part 3: functions in Excel (phase D3)
- **ExcelExporter writes function calls out in full.** A cell that reads a function now holds the function's formula, with each input replaced by the cell it reads: `Margin(Revenue, Cost)` becomes `=((E5-E6)/E5)`. Calls inside calls are written out inside one another, `MIN`, `MAX`, `AVERAGE`, `ABS`, `MOD` and `IFERROR` use Excel's own functions, and brackets follow Excel's order of operations. This works on every tab, inside block instances and vertical blocks, and with the Inputs tab. Before, such a cell showed `#N/A`.
- A comparison inside a function gives 1 or 0 in Excel, as in fmIDE (not TRUE/FALSE).
- **A new Functions tab** (last in the workbook, only when the model uses functions) lists each function version the formulas write out: name, version, definition, description, note and the rows that use it.
- **Before download**, the "differs from fmIDE" list now also names every function case fmIDE shows "?" for (a missing or unreadable definition, functions calling each other in a loop, calls nested too deep, a wrong number of inputs, an input the formula reads with no arrow); Excel shows `#N/A` there.
- A formula that a function call would make longer than Excel allows (8,192 characters) or nest deeper than 64 levels is written as `#N/A` and listed before download, with the advice to put a rectangle in between. Writing such a call stops as soon as it is too long, so a file that repeats inputs over and over can't freeze the page.

## Fix: nodes from files without a size
- A node in a system or module file without a width or height (or with one that isn't a positive number), as in hand-written files such as some of the samples, now gets the usual size for its type. Before, it drew at the wrong size and its arrows were drawn to nowhere. Nothing in the calculation changes.

## Fix: editing nodes in models from hand-written files
- In a model whose node ids came from a file rather than from fmIDE (such as the sample files), editing a node on the canvas failed with "There is no rectangle named …", or could change a different rectangle whose name happened to match the id. This affected typing a rectangle's text, choosing an operator symbol or period shift, plugs, sockets, block roles, formats, per-period values, the reducer chip and the vertical block's port toggle. The canvas now always refers to the node by its id.
- A vertical block's broadcast/indexed toggle couldn't be clicked with the mouse (the output rows covered it, and pressing on it redrew the block). It works again.

## Function plugins, part 2b: functions on the canvas (phase D2b)
- **Insert Function…** (Home → Insert and Insert → My Functions, or the Functions manager's **ƒ Insert**) places a function from your library as a box: "ƒ Name v1", one labelled input per input, and its value and unit. Arrows go into a named input (dragged onto its dot, or onto the box for the first empty one). A box whose function is missing from the model, or can't be read, still draws, with a warning and "?" explaining why.
- **Updating:** a box on an older version than your library's latest shows **⬆**. Update one box, or **Update every use…** in a window that lists every box using that function (the "Not now" ones unticked) and the arrows each would lose. Arrows follow their inputs by name; lost ones are listed first; one undo reverses it all. **Not now** is remembered on the box (`fn.skipped`, an optional field older versions ignore; no file format changed). **Update Function…** is also a command. **⋯ → Change function or version…** swaps a box in place.
- **Copy and paste** take the functions along, into another document too, and add them to your library. Deleting the last box that uses a function removes it from the model, in the same undo step.
- Fix (from phase D1): bringing in a module, a system or a template, or pasting, where the model already had a *different* version under the same number made the incoming boxes show "?". That version now comes in under the next free number in the model, and its boxes follow it.
- Fix: dragging an arrow didn't work in a model whose node ids came from a hand-written file (such as the function samples).
- `window.fm`: `insertFunction`, `updateFunctionNode`, `changeFunction`, `updateFunctionUses`, `skipFunctionUpdate`, `addFunctionDefinition`; `fm.connect` takes a function's input by name or number; `fm.nodes()` shows a function node's `fn`. Macros record them. A ribbon you customised gets Insert Function… and Update Function… in its My Functions group once.
- ExcelExporter still writes `#N/A` for a function call until phase D3.

## Function plugins, part 2a: the Functions manager (phase D2a)
- fmIDE has a **Functions manager** (File → Functions, or Insert → My Functions): your function library, listed by function with each one's versions, notes, formula and inputs. **+ New Function…** opens an editor that reads the definition as you type, shows where a mistake is, and keeps Save off until the formula reads. Calls to your other functions are tied to one version; when two functions share a name, the editor asks which one you mean.
- Versions work as for templates: **Edit as new version…**, change notes, older versions deleted one at a time and the latest only with the whole function. Deleting a function the open model uses warns but doesn't refuse: the model carries its own copy.
- **Import Functions** and **Export Functions** read and write the functions file (version 1, unchanged). Importing never replaces your functions; a version whose number you already use for a different version is added under the next number, and calls to it follow it.
- Fix (from phase D1): opening a model that carries a different version under a number your library already uses no longer puts two "version 2"s in the library; the library's copy is renumbered, and the model keeps and calculates with its own.
- Undo now also covers the function definitions a model carries.
- The Insert tab's group of built-in operators MIN, MAX, AVERAGE, ABS and MOD is now called **Excel Functions**, next to the new **My Functions** group. A ribbon you customised gets My Functions once, on its Insert tab.
- `window.fm`: `saveFunction`, `listFunctions`, `getFunction`, `setFunctionInfo`, `deleteFunction`, `importFunctions`, `exportFunctions`; macros record them. Placing functions on the canvas (phase D2b) comes next.

## Function plugins, part 1: the formula reader and the file formats (phase D1)
- The groundwork for **functions**: formulas you write once, such as `Margin(Revenue, Cost) = (Revenue - Cost) / Revenue`, and use in a model like a built-in operator. This part adds the reader for them (our own parser, which never runs text as code), their calculation in both apps, and the files that carry them. Creating and placing functions in fmIDE comes next (the Functions manager); ExcelExporter writes them out in full after that.
- The syntax is Excel-like and written down in `docs/file-formats.md`: inputs by name, numbers, brackets, `+ - * / ^`, one comparison, `MIN MAX AVERAGE ABS MOD IFERROR`, and calls to other functions, with Excel's order of operations (`-2^2` is 4).
- File formats: system 5, module 3, workspace 4 and templates file 4 can carry function definitions, and there is a new functions file (version 1). A model takes the functions it uses with it in every file. Older files open as before, and an older copy of the apps asks before opening a newer file.
- Until ExcelExporter writes function calls out (phase D3), a cell that reads one shows `#N/A` in Excel, never a wrong number.

## ExcelExporter writes its formulas from the shared formula IR (phase C)
- ExcelExporter now reads the model through the same shared calculation description fmIDE calculates on (the IR). Workbooks are unchanged for every sample model; Generate is faster on large models (about a third less time on a model of about 1,900 nodes).
- Plugs and sockets: both apps now work out which plug feeds which socket from the names themselves, instead of trusting the connections saved in the file. A file whose saved connections were out of date (a plug renamed or removed after saving) used to give ExcelExporter different numbers from fmIDE's.
- Units come from the IR in both apps. fmIDE now also shows the unit of a rectangle fed by a block (worked out through that block, as the workbook already did: $/t × kt inside a block gives $k outside it).
- A block's input port whose source needs a period outside the timeline uses the port's typed number in Excel too, as in fmIDE (Excel wrote 0). A port whose source fails for another reason (a divide by zero) now shows "?" in fmIDE, as Excel shows an error (fmIDE used the port's typed number and hid the error).
- New: before you download, ExcelExporter lists where the workbook will differ from fmIDE — rows where fmIDE shows "?" because something is broken (a loop, an alias to nothing, two arrows into one rectangle, a missing block…) but Excel writes 0 or leaves the cell blank, operators fmIDE doesn't know, and rows left out of the layout that other rows read. It never blocks the download.
- Fix: ExcelExporter could not generate a workbook ("Maximum call stack size exceeded") from a model with a block that contains itself; it now writes 0 there and lists it.
- Fix: a saved ExcelExporter layout was lost whenever fmIDE redrew the connections plugs make (they get new ids each time). The layout's key now leaves them out; layouts saved before are still found.

## fmIDE calculates on the shared formula IR (phase B)
- fmIDE now calculates from a shared description of the model's calculation (the IR, intermediate representation, in `src/shared/`): an operator catalogue with lasting ids, units of measure, and `compileModel`, which reads only the model. Values, error messages, units and the automation interface (`window.fm`) are unchanged; ExcelExporter moves onto the IR next (phase C).
- Faster: on a large model (about 1,900 nodes, 24 periods) a full calculation takes about a third of the time it did.
- Units on the canvas are worked out from the IR. They update after every change as before; while a rectangle is being dragged, they update when it is dropped.

## The canvas and Excel give the same numbers (formula IR, phase A)
- A new test compares fmIDE's value of every rectangle, in every period, with the workbook recalculated by LibreOffice, for every sample model. It found these differences, now fixed so both apps agree:
- `%` works like Excel's MOD: the result takes the divisor's sign (−7 % 3 is now 2 in fmIDE, as in Excel).
- A comparison with three or more inputs, a < b < c, means a < b and b < c (fmIDE used to compare the first result, 1 or 0, with c). A comparison with one input is now an error in both apps (Excel got an invalid `AND()`).
- `abs` with more than one input is an error in Excel too (`#N/A`; Excel used to ignore the extra inputs).
- `iferror` with one input that fails, or with nothing wired in, gives 0 in fmIDE too.
- A period ticked under "Which periods use this rectangle's own number?" uses the typed number in fmIDE even when the rectangle is wired, as Excel already did.
- A corkscrew's opening balance (a typed number, fed by a period shift) now shows the typed number in period 1 in Excel, as fmIDE already did (Excel wrote 0, so every later period was off). A rectangle without a typed number shows 0 there, now as a number instead of the formula `=0`.
- A rectangle fed by an operator that nothing feeds shows 0 in fmIDE when it has no typed number (it showed "?"), as in Excel.
- A wired rectangle whose source fails (e.g. a divide by zero) shows "?" in fmIDE instead of falling back to its typed number, as Excel shows an error.
- Fix: in a file that used the same node id on two canvases, fmIDE could show one canvas's number on the other. Each canvas now keeps its own values.

## Warning when more than one plug feeds a socket; fix for deleting a canvas with plugs
- fmIDE: plugs feeding the same socket are added together. When there is more than one, the socket shows **⚡ name ×2** in amber, and hovering lists the plugs (for example, the same Net Income added twice by building a recipe next to the canvas the template was made from). Building a recipe and the recipe check list such sockets too. Nothing is blocked, because adding several plugs can be intended.
- Fix: deleting a canvas left behind the automatic connections from its plugs, so a socket that other plugs still fed could show 0 until the next change. Deleting a canvas now rebuilds the connections and recalculates.

## Recipes: templates made of templates
- fmIDE: a **recipe** lists canvas templates to add together, each at its latest version or a fixed one, for example Three Statements = Income Statement (latest) + Balance Sheet (v2) + Cash Flow (latest). **Templates → + New Recipe…** picks the parts, their versions and order, with a live check for sockets that no plug in the parts feeds.
- **Build (add canvases)** adds one canvas per part, each linked to its template (so "Update this canvas" works on it), and plugs and sockets connect them by name. It warns when a fixed version in your library differs from the one the recipe was made with, skips parts you don't have, and lists sockets nothing feeds. Undo removes the whole build. Recipes have versions like other templates (**Edit as new version…**).
- Automation: new `saveRecipe`; `insertTemplate` builds a recipe and returns the new canvases, warnings and unfed sockets.
- File formats: the templates file and the workspace are now version 3 (they can hold recipes). Older files open as before; ExcelExporter reads the new workspace version; an older fmIDE asks before opening a version 3 file.

## Canvases remember their template; "Update this canvas"
- fmIDE: a canvas made from a canvas template (Add to new canvas, or Add to current canvas on an empty canvas) remembers the template and version. Saving the canvas as a template links it too.
- When a newer version is in your library, a bar above the canvas says so, and the canvas tab shows ⬆. **Update this canvas…** shows the change notes, which input values will be kept and which inputs the new version dropped, and warns when the canvas has changes of its own. The update keeps the canvas's name, its input values (matched by rectangle name, including values per period) and the links other canvases' aliases have to rectangles that still exist. Undo reverses it. **Not now** hides the notice until an even newer version appears.
- New commands **Update Canvas from Template…** (can also go back to an older version) and **Unlink Canvas from Template**. New automation actions `updateCanvasFromTemplate` and `unlinkCanvasFromTemplate`; `fm.canvases()` reports each canvas's template.
- File formats: `system` is now version 4 (a canvas can carry its template link). Older systems open as before; ExcelExporter reads version 4 and its workbooks are unchanged; an older fmIDE asks before opening a version 4 file.

## Template versions
- fmIDE: every template now belongs to a **family** — a lasting random id, so templates from different people never clash — and has a **version number** (1, 2, 3) and a short **change note**. **Templates → ⤴ Save as new version** saves the open canvas (or system) as the next version. Saving under a new name starts a new template; under a name already in use, fmIDE asks whether to make a new version or pick another name.
- The Templates window lists each template once, at its latest version, with **▸ older versions** underneath (newest first) to preview or add. **✎ Edit info** renames all versions together; the note belongs to one version. Older versions can be deleted one by one, but the latest only with the whole template, so a version number is never used twice. **Remove duplicates…** compares latest versions and removes whole templates.
- Automation and macros: `insertTemplate` takes `Name@latest`, `Name@3`, or the family id in place of the name. A recorded macro writes `Name@N` when an older version was added.
- Importing: a version you already have is skipped. A different version with a number you already use is added as the next number, with a note, and the import message says so.
- File formats: `fmIDE-templates` and `fmIDE-workspace` are now version 2. Older files, documents and the autosave are upgraded as they are read (each template becomes version 1 of its own family). ExcelExporter reads the new workspace version. An older fmIDE asks before opening a file saved by this version.

## Several plugs on one rectangle
- fmIDE: a rectangle can carry more than one plug name, each feeding the operators whose socket has that name — for example "Income Tax" feeding both "to Income Tax expense" and "to CF Income Tax paid". The 🔌 editor lists one chip per plug (✕ removes it) and adds a typed name with Enter; the rectangle shows all of them. Automation: `setPlug` still sets a single plug (replacing the others); new `addPlug`, `removePlug` and `setPlugs`.
- File formats: `system` is now version 3 and `module` version 2 (a rectangle's `plug` became a list, `plugs`). Older files, templates, documents and the autosave are upgraded as they are read; ExcelExporter reads the new version, and its workbooks are unchanged.

## "Remove duplicates…" — choose what must match
- fmIDE: **Templates → 🧹 Remove duplicates…** (and the command "Remove Duplicate Templates…") now opens a window. Kind and the calculation must always match; you tick whether the **name**, **layout and formatting**, **group** and **description** must match too (defaults: name only). Internal ids and counters are always ignored, so re-arranged or re-saved copies of the same calculation are found. Each set lists its templates with a preview; you pick which one to keep, see how many will be removed, and confirm (or Cancel). The tick boxes are remembered.
- Imports still skip only exact copies.

## Fix: "Remove duplicates" removed originals too; new "Clear all templates"
- fmIDE: **Remove duplicates** removed every template that had a copy, originals included, when the copies shared an internal id with their original (which an older Import Workspace did). It now removes only the copies. On start-up every template now gets its own id, and new ids no longer restart at 1 after a reload (which reused a saved template's id). So Delete, selection and Remove duplicates each act on one template.
- New in the Templates window: **🗑 Clear all templates** (also the command "Clear All Templates"). It asks first and removes templates only.

## No more duplicate templates
- fmIDE: **Import Workspace** and **Import Templates** now add only the templates you don't already have (same name, kind and content), like **Open** already did. Before, importing a file that held your own templates added a full second copy of each. Templates with the same name but different content are still both kept.
- New in the Templates window: **Remove duplicates** (also the command "Remove Duplicate Templates"), shown when exact copies exist; it asks first and keeps one of each.

## ExcelExporter says when a new version is ready
- On the web app, ExcelExporter now shows the same "A new version is ready" notice as fmIDE, with Reload (your layout is kept; load your file again) and Later. Before, it silently stayed on the old version. Once one open tab switches to a new version, every other open tab of fmIDE or ExcelExporter gets the notice too.
- The preview comment on a pull request now leads with the address of that exact version, which the browser can't have an older copy of.

## Unconnected block inputs are real inputs in Excel
- ExcelExporter: when nothing feeds a block instance's input (no arrow, or an arrow from something fed by nothing, such as an operator with an empty socket), that input gets its own row on the instance's tab, holding the number typed in the block, just as fmIDE uses it. The block's formulas refer to that row (before, they used a typed 0), and "Gather inputs on a separate tab" gathers it, one row per instance. Inputs that are fed work as before.

## Search in the Templates window
- fmIDE: **File → Templates** has a search box, with the cursor in it when the window opens. It matches like the Command Launcher (Ctrl/Cmd+K): part of a name, or its group or description, best match first with the matched letters in bold. ↑ ↓ move the selection (the preview follows), Enter runs the main button (Add to current canvas, or Add System; never Replace System), and Esc closes the window.

## Inputs tab gathers Block Input rectangles
- ExcelExporter: "Gather inputs on a separate tab" now also gathers rectangles marked **Block Input** in fmIDE (for example Volume and DSO), when their canvas is not used as a block anywhere. Before, they stayed on their own tab as typed numbers. Block Inputs of a canvas that is used as a block are still left alone: each instance feeds them.

## Published online (build step 5b, part 2)
- fmIDE is published automatically to Cloudflare Pages (`https://fmide.pages.dev`) each time a change is merged and the tests pass; each pull request gets its own preview address. People who have it open or installed see the update notice.
- The published site has a strict security policy: each page runs only its own scripts and connects only to the site itself, so nothing can be loaded from or sent to another site, and a script smuggled in through a file is refused.
- Fix (found while preparing this): opened offline, ExcelExporter could fail to load, because Cloudflare shortens page addresses with a redirect. The offline copy now stores clean copies of redirected pages.

## Licences (build step 5b, part 1)
- fmIDE is **open core**: fmIDE, the shared code, tools and tests are open source under the Apache License 2.0; ExcelExporter is free to use (including at work) but proprietary; the file-format documentation is under CC BY 4.0. `LICENSING.md` explains which licence covers what.
- Each app carries a one-line licence notice, and the web app ships the licence files (`LICENSE.txt`, `NOTICE.txt`, `ExcelExporter-LICENSE.txt`).

## Installable web app (build step 5a)
- fmIDE can be installed as an app (a PWA, progressive web app) from the web version: its own window and icon, works offline after the first visit, and opens `.fmide` files double-clicked in the operating system (Chrome and Edge on desktop). Nothing is published yet; `npm run build` writes the web version to `site/`, and `npm run serve` shows it locally.
- New versions download in the background; a notice offers **Reload** (your work is autosaved first and comes back if unsaved) or **Later**.
- New commands in a File-tab App group: **Open ExcelExporter** (in its own window) and **Install fmIDE** (when the browser offers installing).
- The files in `apps/` stay single self-contained HTML files that work opened from disk; nothing changes for them.

## Preferences file (build step 4c)
- **File → Export Preferences…** / **Import Preferences…** (also in Customize Ribbon): your keyboard shortcuts, ribbon layout, Quick Access Toolbar, collapsed ribbon and KeyTips key, in one shareable file (`fmIDE-preferences.json`, a new file kind). Import asks once, then replaces exactly those settings; your model, templates, macros and format presets are never touched. Macro shortcuts stay your own.
- Ribbon layouts read from files (preferences and workspaces) are checked and cleaned before use, and a KeyTips trigger from a file must be a modifier key or a valid shortcut.
- Other readers point preferences files to the right place, in fmIDE and ExcelExporter.

## Documents (build step 4b)
- fmIDE works like a document app: **New**, **Open…** (Ctrl/Cmd+O), **Save** (Ctrl/Cmd+S), **Save As…** (Ctrl/Cmd+Shift+S) and **Open Recent…** (up to 10) in a new Document group on the File tab. A document is a `.fmide` file, which is exactly the workspace JSON, so no new file format. Chrome and Edge save straight back to the file. Other browsers download `name.fmide`, and Open Recent reopens the copy kept in the browser, saying so.
- Unsaved changes show as a dot in the window title. New, Open and Open Recent ask Save / Don't save / Cancel, and closing the tab asks "Leave site?".
- Autosave also runs about 2 seconds after each change. After a crash or restart with unsaved changes, fmIDE says "Recovered unsaved changes to …" and offers Save.
- Opening a `.fmide` takes the model and its format roles from the file, and adds its templates and macros to yours (only ones you don't already have). Your shortcuts and ribbon are left alone. Import Workspace still replaces everything.
- Ribbons customised before this release get the Document group once. If you remove it, it stays removed.
- ExcelExporter's model picker accepts `.fmide` files.
- Fix: Import Workspace added the file's format presets next to the existing ones, so after an import there were two of each role and the file's edited roles were ignored. It now replaces presets with the same name and keeps the user's other presets.

## Browser storage on IndexedDB (build step 4a)
- Both apps now keep their autosave in the browser's IndexedDB instead of `localStorage` (`src/shared/store.js`): fmIDE's workspace in the `fmIDE` database, ExcelExporter's saved layouts in `fmIDE-ExcelExporter`, under the same keys as before. Nothing changes on screen.
- What an older version saved in `localStorage` is copied across once, on the first start after the upgrade, and the old copies are kept. Where IndexedDB isn't available (some browsers block it for pages opened from disk, or in private windows), both apps fall back to `localStorage`.
- fmIDE also autosaves as soon as the page is hidden (switching tab, minimising, closing), as well as every 8 seconds. ExcelExporter still saves on every change, and again when the page is hidden.
- On the first change, each app asks the browser once to keep its data (`navigator.storage.persist()`). The answer is remembered and it never asks again. Some browsers (e.g. Firefox) show the user a question.
- The autosave-failure warnings now react to failed IndexedDB writes, with the same wording.

## Shared code (build step 3b)
- Logic both apps need now lives once in `src/shared/` and is built into both: escaping and validation helpers, the input-rectangle rule, the format-role defaults, and the file-format core (shared versions and upgrades, kind inference, version check). No change in behaviour, with one exception: fmIDE now tells you an old ExcelExporter mapping file (saved before file kinds existed) belongs in ExcelExporter, as ExcelExporter already recognised it.

## Source split (build step 3a)
- The apps' source now lives in `src/` (page, styles and ordered script pieces per app); `npm run build` (`tools/build.js`, Node only) generates the two single-file apps in `apps/`. The generated files matched the previous hand-edited ones byte for byte; each now starts with a "Generated from src/" comment. CI fails if `apps/` doesn't match `src/`.

## Test suite
- `npm test` runs every check that used to be done by hand (see `tests/README.md`), offline, locally and on GitHub Actions: Excel structure and fidelity, LibreOffice-recalculated values, layout rules, format roles, security, file formats, UI flows, and formula/value snapshots.

## Both apps
- File-format versions: every file type has `kind` + `version`; one reader per app migrates older files, rejects the wrong kind with a clear message, and asks before opening a file from a newer version.
- Security: text from files is always displayed as plain text; coordinates and colours are validated.
- Format roles: all formatting defined once in fmIDE (Inputs, Calculations, Links, Headers, Section Headers, Labels, Notes); per-style Excel border sides and "Use Excel's default font size".
- Input rule shared by both apps: a rectangle fed by an operator that nothing feeds counts as an input.
- Autosave-failure warnings.

## ExcelExporter
- Built-in Excel writer replaces the external library: works offline, formulas recalculate on open, empty cells keep formatting (confirmed in Windows and iPhone Excel).
- Scenarios per input variable and global cases on a Scenarios tab.
- Inputs tab: gather all inputs on one tab (group by tab / canvas / none, sheet or alphabetical order); original rows link to it.
- Fixed column layout on every tab: label, UOM, Vintage, helper columns, one blank spacer, then periods.
- Vertical blocks: Vintage column, helper columns instead of repeated INDEX, formulas identical down and across the vintage block; Vertical Index rows removed.
- Comparisons export as native TRUE/FALSE (with N() where Excel would otherwise misread them).
- Row sorting (calculation order, canvas position, alphabetical) with Undo; right-click menu in Tree view; Reset Mapping to Defaults.
- Truly empty cells instead of empty text (no more #VALUE! when referencing a blank).
