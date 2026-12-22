# The one-minute advert — the brief

The owner's request of 29 November 2026, outside the build order: "a one-minute fmIDE ad video, perhaps animation". Approved ("Go") with the recommended choices: **music and words on screen, no voice**; **16:9 (1920 × 1080) and a 9:16 vertical cut**; the video kept in `videos/` (Git ignores it), not published; the music the owner's to choose (none is bundled).

## How it is made

`npm run record-ad` (`tools/record-ad.js`) films the **real apps** in Playwright's Chromium, as the tutorial videos are filmed (`tools/record-tutorials.js`, help phase H4b — its pointer and pace are reused), so every frame is what the apps really do and it can be filmed again whenever their look changes. The "animation" is the title cards: small pages of the tool's own with CSS motion (`tools/ad-storyboard.js`), filmed the same way. ffmpeg cuts each segment to its exact length, joins them, adds the music (or silence) and makes the vertical cut.

- **The apps are not changed.** The pointer and the captions over the apps are init scripts of the recorder's own, as the tutorial videos' pointer is. The apps are served from `apps/`; any other request stops the recording (no network).
- **The storyboard is data** (`tools/ad-storyboard.js`): each segment's page, length, captions and card words. Test group 101 checks it: 60 s in all, the commands it presses exist, captions short, nothing personal.
- **The apps on a 1024 × 576 page at 1.875×**, so their words are large enough on a phone; the cards on 1280 × 720 at 1.5×. Both make 1920 × 1080.
- **Filmed by the browser's own screencast** (the DevTools protocol), not Playwright's video: Playwright records a page at its CSS size and pads the rest of the frame, so a page at 1.875× came out as a 1024 × 576 picture in the corner. The screencast sends the page's real pixels, a frame each time it changes; each frame is held until the next, at 30 a second.
- **The workbook card** is drawn from the real `.xlsx` ExcelExporter wrote during the film (read with exceljs, a dev tool): its cells, and the Profit cell's own formula in the formula bar with the cells it reads lit. A formula's number is fmIDE's own result for that row and year (ExcelExporter writes formulas, not results).
- **The vertical cut** puts the film in a band of a 1080 × 1920 frame (the name above it, the line and the site below), drawn by a page of the tool's own.

## The storyboard (60 s)

| Time | Segment | On screen | Words |
|---|---|---|---|
| 0–5 s | hook | card: formulas scattered, falling away | Financial models shouldn't be a maze of cell references. |
| 5–17 s | build | fmIDE: the pointer places Price, Volume, Unit cost, Revenue, Costs, Profit and three operators, draws the arrows; the years step 2027 → 2030 | Draw the logic: values, operators, arrows. / Every year works out as you build. |
| 17–20.5 s | open-excel | fmIDE: File → Open ExcelExporter | One click to Excel. |
| 20.5–23.5 s | exporter | ExcelExporter with the model, ⬇ Generate .xlsx | One click to Excel. |
| 23.5–28.5 s | sheet | card: the workbook's grid, E9's `=E7-E8` typed into the formula bar | Real formulas, not pasted numbers. |
| 28.5–30 s | open-graph | fmIDE: File → Open fmGraph | Drag an input. See everything it moves. |
| 30–40 s | graph | fmGraph (Choose for me's board): Price dragged to 16, Unit cost to 5; the bars move | (the same) |
| 40–50 s | viewer | the showcase viewer on a phone held sideways: Volume +30 %, then Logic | Share it read-only, even on a phone. |
| 50–55 s | trust | card | One file. Works offline. Nothing uploaded. Nothing to install. |
| 55–60 s | close | card | fmIDE · Draw the logic. Get the workbook. · fmide.pages.dev · Opens in any browser |

Each claim is what the apps do today (the trust line: `CLAUDE.md`, "How the code is built"). "Free" is not claimed: that is the owner's to say.

## Output (`videos/ad/`)

`fmIDE-ad.mp4` (H.264, AAC, 60.0 s), `fmIDE-ad-vertical.mp4`, `fmIDE-ad.srt` (the words, timed, for platforms that show their own captions), `fmIDE-ad-storyboard.md`; `--keep-clips` keeps each segment; `--music FILE` lays a track under it, faded in and out (silence otherwise, so every platform finds a sound track).

## Needs

The test tooling (`npm ci`: Playwright, exceljs) and **ffmpeg** with libx264 (on a Mac `brew install ffmpeg`). Best made on the owner's computer, so the fonts are the ones people see.

## How it turned out

Built on 29 November 2026 in one branch. Filmed in the cloud session: 60.0 s, both cuts; frames looked at for each segment (the first films, with Playwright's video, showed the apps in a corner of the frame — hence the screencast). Found on the way (not changed here):

- ExcelExporter's year headers start from its own Settings value (2027 by default), not fmIDE's period names: a model with periods 2026–2029 gets 2027–2030 in Excel. The advert names its years 2027–2030 so they agree.
- The showcase viewer on a phone held sideways (844 × 390): the "Made with fmIDE" mark sits over the ▶ Play button.

Since the video course (`docs/course-brief.md`, 29 November 2026), the filming engine is shared: `tools/film.js` (the browser, the screencast, segments, clips, joining, the vertical cut) and `tools/film-pages.js` (the cards and the overlay); `tools/record-ad.js` keeps the advert's own scenes.
