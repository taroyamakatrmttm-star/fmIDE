# The video course — the brief

The owner's request of 29 November 2026, after the one-minute advert (`docs/ad-video-brief.md`): "make such one-minute ads introducing all features, in the order users should learn to master fmIDE, ExcelExporter, fmGraph and fmShowcase; each video 1–3 minutes; as many videos as possible". Approved with every recommendation, and three notes: **every feature covered in detail** (the operators were an example, not the only subject), **the advert's style, not a plain tutorial** ("keep them like ads to attract audience"), and **made so short videos can be joined into longer ones later**.

## The choices (all as recommended)

1. **Words on screen and a timed script per video**, no voice yet; a voice can be recorded over the script later (help phase H4c waits on recordings too).
2. **One video per manual lesson and per operator**, about 110 in all, split further where a lesson holds several features.
3. **Kept in `videos/course/`** on the owner's computer (Git ignores it); where they are published is decided later.
4. **The order**: the manual's, with Excel import inside the ExcelExporter section and macros at the end of the fmIDE section.

## The sections and phases (one branch and review each)

| Section | About | From | Phase |
|---|---|---|---|
| A — Start here | 11 | Part 1, lessons 2.1–2.3 | 1 (this one) |
| B — Every operator | 32 | lessons 2.4, 2.5: an overview, then one each | 2 |
| C — Building bigger | ~9 | lessons 2.6–2.14 | 3 |
| D — Reusing your work | ~12 | Part 3 | 3 |
| E — Macros and scripting | ~5 | Part 4 | 4 |
| F — ExcelExporter | ~22 | Part 5, then Part 7 | 4 |
| G — fmGraph | ~9 | Part 6 | 5 |
| H — fmShowcase | ~5 | Part 8, the advert as the trailer, the course list | 6 |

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

Each is 1:01 to 1:06; the section 11:25 in all, 10:15 joined (one hook and one "next" in place of eleven).

## How phase 1 turned out

Built on 29 November 2026 on the advert's branch. Every section-A episode filmed in the cloud session, its frames looked at. Found on the way:

- ExcelExporter's ← Back to fmIDE closes its window; the recorder now holds a segment by the clock, not by the page.
- Help's search results keep hidden copies of their links; episodes pick visible ones.
- The rectangles are readable at 1080p but small on a phone screen: filming the canvas at 125 % zoom would make them bigger (the owner's choice; the layouts would move with it).
