# The video course — the brief

The owner's request of 29 November 2026, after the one-minute advert (`docs/ad-video-brief.md`): "make such one-minute ads introducing all features, in the order users should learn to master fmIDE, ExcelExporter, fmGraph and fmShowcase; each video 1–3 minutes; as many videos as possible". Approved with every recommendation, and three notes: **every feature covered in detail** (the operators were an example, not the only subject), **the advert's style, not a plain tutorial** ("keep them like ads to attract audience"), and **made so short videos can be joined into longer ones later**.

## The choices (all as recommended)

1. **Words on screen and a timed script per video**, no voice yet; a voice can be recorded over the script later (help phase H4c waits on recordings too).
2. **One video per manual lesson and per operator**, about 110 in all, split further where a lesson holds several features.
3. **Kept in `videos/course/`** on the owner's computer (Git ignores it); where they are published is decided later.
4. **The order**: the manual's, with Excel import inside the ExcelExporter section and macros at the end of the fmIDE section.

## The sections

Phase 1 was section A, reviewed by the owner; on 30 November 2026 the owner asked for **125 % zoom** from section B on and for sections B to H **without stopping** unless a decision was theirs. Every manual lesson (72) has an episode, and every operator of the catalogue one of its own; test group 102 checks both, so a new lesson or operator fails until it has one.

| Section | Episodes | Length | From |
|---|---|---|---|
| A — Start here | 11 | 11:20 | Part 1, lessons 2.1–2.3 |
| B — Every operator | 32 | 32:16 | lessons 2.4, 2.5: an overview, then one per operator (`tools/course/b-operators.js`, one table) |
| C — Building bigger | 13 | 13:08 | lessons 2.6–2.14, a tablet and a phone too |
| D — Reusing your work | 12 | 12:08 | Part 3 |
| E — Macros and scripting | 5 | 5:04 | Part 4 |
| F — ExcelExporter | 19 | 19:17 | Part 5, then Part 7 (the import samples) |
| G — fmGraph | 11 | 11:07 | Part 6 |
| H — fmShowcase | 5 | 5:12 | Part 8 |
| **All** | **108** | **1:49:29** | |

**Section B, made from one table.** Each operator's episode opens a small model of its own with numbers that change year to year (2027–2030), takes the operator from the Insert tab, draws its arrows and presses F9, steps through the years, shows the catch on a card, then opens ExcelExporter, generates the workbook and shows the real formula from it on a sheet card. The numbers in the captions are worked out in Node by the shared calculation (`src/shared/ir.js`) on the same model, so they can't differ from what is filmed.

**What the recorder learned for B–H:** zoom (125 %); the Insert tab's operator buttons; a sheet card from the workbook just made, on any tab; documents with several canvases, or opened from a sample file; episodes that start in ExcelExporter; a tablet (touch, 1180 × 820) and a phone (390 × 844, upright on the dark background; captions wrap); importing a sample workbook; a code card that types a script (for `window.fm`, `window.fmGraph` and the batch tool), the script then run for real.

**Where the apps can't be filmed,** a card says it plainly: the community library and sharing to it (they live on the website and GitHub), the terminal commands of the batch tool and the gallery.

## How an episode is made

Like the advert (`tools/film.js`, its engine now shared): the real apps filmed in Playwright's Chromium by the browser's own screencast, at 1920 × 1080, with the pointer, between cards of the tool's own (`tools/film-pages.js`). No network; the apps are not changed.

Every episode has the same five parts, so any run of episodes joins into one film:

| Part | Length | What |
|---|---|---|
| hook | 3.5 s | A bold line or two, the episode's pieces (signs, keys, numbers) floating behind |
| title | 2.5 s | fmIDE · the code (A01…) · the title, the section's colour |
| scenes | 45–160 s | The apps at a person's pace: big captions, a ring round what is pressed, the keys as keycaps; or a card between, for what the apps can't show |
| points | 4.5 s | "You just saw": three or four ticks |
| next | 3 s | The next episode's title, and the site |

- **The episodes are data and small acts** (`tools/course/a-start.js`, one file per section): each episode names its manual lessons, its hook, its scenes (each with its length, captions and what it does through the recorder's helpers: press a ribbon command, type a rectangle, draw an arrow, show keys, open ExcelExporter or fmGraph) and what it showed. `tools/course.js` puts them in order and wraps them in their cards; it never runs the apps.
- **Joining**: `npm run record-course -- --join A01-A11` joins episodes already filmed, without filming again: the first hook, every title, scene and "you just saw", the last "next"; it writes `FILE-chapters.txt` (each episode's start, the first at 0:00, the form video sites read as chapters) and the captions. Every clip is made alike (H.264, 30 frames a second, the sound AAC 48 kHz), so clips join as they are.
- **Captions**: each episode's `.srt` comes from the times the captions were really shown while filming; its `-script.md` gives each part's time and words, for a voice-over.

## Commands

- `npm run record-course` films every episode; `npm run record-course -- A03 A05-A07 B` some of them; `--keep-going` films the rest when one fails (and saves a picture of the screen where it failed); `FILM_MEASURE=1` prints how long each scene's actions take.
- Output: `videos/course/<id>/<id>.mp4`, `.srt`, `-script.md`, `clips/` (each part, and `parts.json`, kind `fmIDE-course-parts` 1, read only by `--join`); `videos/course/course.md`, the list.

## Section A — Start here (phase 1)

| | Title | Lessons |
|---|---|---|
| A01 | Four apps, one model | 1.1, 1.2 |
| A02 | Never hunt for a command | 1.3 |
| A03 | Ctrl+K finds anything | 1.3 |
| A04 | Help that stays beside you | 1.3 |
| A05 | Save it. Open it. Never lose it. | 1.4 |
| A06 | Make it yours | 1.5 |
| A07 | Your first model | 2.1 |
| A08 | Inputs, calculations and changes | 2.1 |
| A09 | Time, built in | 2.2 |
| A10 | Carry it forward | 2.3 |
| A11 | Own numbers, any distance | 2.3 |

Each is 1:00 to 1:06; the section 11:20 in all, 10:15 joined (one hook and one "next" in place of eleven).

## How phase 1 turned out

Built on 29 November 2026 on the advert's branch. Every section-A episode filmed in the cloud session, its frames looked at. Found on the way:

- ExcelExporter's ← Back to fmIDE closes its window; the recorder now holds a segment by the clock, not by the page.
- Help's search results keep hidden copies of their links; episodes pick visible ones.
- The rectangles are readable at 1080p but small on a phone screen: filming the canvas at 125 % zoom would make them bigger (the owner's choice; the layouts would move with it).

## How sections B–H turned out

Written and filmed on 30 November 2026 in the cloud session, every episode's frames looked at. Found and fixed on the way:

- **Workbook cards show what Excel shows:** a comparison or AND / OR / NOT as TRUE / FALSE, a value that can't be worked out as #DIV/0! or #N/A (`excelLogical` in `tools/record-ad.js`, checked by group 101). fmIDE's `getValue` throws for such a value, which had ended a row early.
- **A comparison reads its inputs by where they sit**, inside a block too: the vertical block of C04 is laid out left to right in reading order, as the manual says.
- **Hidden elements** (a button shown only with older versions, the block tabs list, the round-trip line) made scenes wait; the ring now goes only on visible ones. fmGraph's Boards ▾ is a fold-out (`<summary>`), opened by a click.
- **A second chart goes below the first,** off the screen: each chart added is scrolled into view.
- **Phone captions** are worked out when shown, once the phone's page has its real width (at the start it can be 980 wide), so they wrap.
- **Where a caption said more than the screen showed** (Simplify's range, the gallery's Share link, the Inputs tab's links), the words were changed to what is shown.

Not changed here, suggested as tasks of their own: the viewer's "Made with fmIDE" mark covers ▶ Play on a phone held sideways; ExcelExporter's period headers come from its own Settings, not fmIDE's period names.

## Publishing on YouTube

The owner's choices of 1 December 2026: **the 108 episodes one by one, in eight playlists (one per section), plus the advert**, on the project's own YouTube channel; no voice for now; and **the owner's name comes out of the public places first** (the deferred "Before sharing the project" in `docs/decisions.md`), so the videos stay Unlisted, or unpublished, until then.

`npm run course-youtube` (`tools/course-youtube.js`) writes the upload kit into `videos/course/youtube/`, from the episodes themselves: a `.txt` per video (title, description, playlist, tags, file and captions), `upload-list.csv` in order, `README.md` (the steps in YouTube Studio and the eight playlists) and `video-ids.csv`, where each video's link goes once uploaded (never overwritten). The owner uploads in YouTube Studio: YouTube's own interface for programs allows only about six uploads a day, and it needs the channel's sign-in. Titles and descriptions keep within YouTube's limits and write `<` and `>` as `＜` `＞`, which YouTube accepts (group 102).

## Status (1 December 2026)

| | Item | Status |
|---|---|---|
| 1 | The advert (`npm run record-ad`) and the course, 108 episodes (`npm run record-course`) | ✅ Merged (#199). Filmed and downloaded by the owner into their own folder; not in Git |
| 2 | The YouTube upload kit (`npm run course-youtube`) | ✅ Built |
| 3 | The whole suite (`npm test`) after #199 | Waiting: the owner runs it on their computer (GitHub Actions are off); #199 changed only tools, tests and docs |
| 4 | `main` pushed to Codeberg | Waiting: the owner (`git push codeberg main`) |
| 5 | The viewer's "Made with fmIDE" mark covering ▶ Play on a phone held sideways (found in H01/H04) | In progress: its own session and branch |
| 6 | ExcelExporter's period headers ignoring fmIDE's period names (found in the advert and section B) | In progress: its own session, options first (the owner's decision). If the headers change, the sheet cards of section B and section F's episodes may need filming again |
| 7 | The owner's name out of the public places (`docs/decisions.md`, "Before sharing the project") | Waiting: the owner; it comes before the videos go public |
| 8 | Upload to YouTube (kit item 2), Unlisted until item 7 | Waiting: the owner |
| 9 | H4c, Help's video links, from these episodes (each Help topic and tutorial linked to the episodes of its manual lessons; `src/help/videos.js` keeping YouTube ids) | Next once item 8 gives the links; its plan to be approved first (it changes decision 8's "a video per tutorial") |
| 10 | A voice-over (each episode's `-script.md` is timed for one), music | Later, the owner's choice; no voice for now |
| 11 | Saying "free" in the words | The owner's to say; the advert and the kit avoid it (group 101 and 102 check) |
