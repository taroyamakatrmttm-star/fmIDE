#!/usr/bin/env node
// The one-minute advert's storyboard (docs/ad-video-brief.md): what is on screen, for how long,
// and the words it shows. Data and page text only: the recorder (tools/record-ad.js) films it,
// and test group 101 checks it in Node (the segments add up to 60 s, every command it presses
// exists, the captions are short, no personal names).
//
// The advert has no voice: the words are on screen (captions over the apps, and the title
// cards' own text), so it works with the sound off, as most social video is watched.
// Music is optional (record-ad.js --music FILE).
//
// A segment is filmed on one page: a card (a page of this file's own, animated with CSS), or
// one of the apps — fmIDE, its ExcelExporter or fmGraph window, or the showcase viewer shown on
// a phone held sideways. The segments play one after another, each cut to its own length.
//
//   node tools/ad-storyboard.js     prints the storyboard as Markdown
//
// Node only, no packages, no network.
'use strict';

const TOTAL_SECONDS = 60;
const { FILM, APP_SIZE, CARD_SIZE, VERTICAL, SITE, PHONE, FRAME_BAND, esc, cardPage, phoneStage, verticalFrame, CAPTION_SCRIPT } = require('./film-pages.js');
// Captions over the apps: one line, at most this many characters (large type, read at a glance).
const CAPTION_MAX = 52;

// The model the advert builds: a small shop, four years. Numbers chosen so Profit grows; placed
// high enough on the canvas that the caption at the foot of the screen covers none of it.
const MODEL = {
  file: 'Coffee Shop.fmide',                   // opened first (empty), so the apps show its name
  canvas: 'Shop',
  periods: ['2027', '2028', '2029', '2030'],   // ExcelExporter's first year is 2027 unless Settings says otherwise
  rects: [
    { key: 'price', name: 'Price', value: 12, uom: '$', x: 60, y: 10 },
    { key: 'volume', name: 'Volume', value: 80, uom: 'units', x: 60, y: 120, periodValues: '80, 95, 110, 130' },
    { key: 'cost', name: 'Unit cost', value: 7, uom: '$', x: 60, y: 230 },
    { key: 'revenue', name: 'Revenue', x: 380, y: 45 },
    { key: 'costs', name: 'Costs', x: 380, y: 185 },
    { key: 'profit', name: 'Profit', x: 700, y: 115 },
  ],
  operators: [
    { key: 'times1', op: '×', x: 300, y: 65, from: ['price', 'volume'], to: 'revenue' },
    { key: 'times2', op: '×', x: 300, y: 205, from: ['volume', 'cost'], to: 'costs' },
    { key: 'minus', op: '−', x: 620, y: 135, from: ['revenue', 'costs'], to: 'profit' },
  ],
};

// The segments, in the order they play. `on`: card | fmIDE | ExcelExporter | fmGraph | viewer.
// `captions`: [{ at (s from the segment's start), text }] shown over an app; a card has its own.
// `captionAt`: 'bottom' (left out) or 'top', where nothing of the app's that matters is.
// `commands`: the fmIDE commands the segment presses (checked to exist).
const SEGMENTS = [
  { id: 'hook', on: 'card', seconds: 5,
    card: { kind: 'hook', lines: ['Financial models', 'shouldn’t be a maze', 'of cell references.'] } },
  { id: 'build', on: 'fmIDE', seconds: 12,
    captions: [{ at: 0.3, text: 'Draw the logic: values, operators, arrows.' },
      { at: 8, text: 'Every year works out as you build.' }] },
  { id: 'open-excel', on: 'fmIDE', seconds: 3, commands: ['openExcelExporter'],
    captions: [{ at: 0, text: 'One click to Excel.' }] },
  { id: 'exporter', on: 'ExcelExporter', seconds: 3,
    captions: [{ at: 0, text: 'One click to Excel.' }] },
  { id: 'sheet', on: 'card', seconds: 5,
    card: { kind: 'sheet', title: 'Real formulas, not pasted numbers.', cell: 'Profit' } },
  { id: 'open-graph', on: 'fmIDE', seconds: 1.5, commands: ['openFmGraph'],
    captions: [{ at: 0, text: 'Drag an input. See everything it moves.' }] },
  { id: 'graph', on: 'fmGraph', seconds: 10.5, captionAt: 'top',
    captions: [{ at: 0, text: 'Drag an input. See everything it moves.' }],
    drags: [{ slider: 'Price', to: 16 }, { slider: 'Unit cost', to: 5 }] },
  { id: 'viewer', on: 'viewer', seconds: 10,
    captions: [{ at: 0, text: 'Share it read-only, even on a phone.' }],
    drags: [{ slider: 'Volume', to: 30 }] },
  { id: 'trust', on: 'card', seconds: 5,
    card: { kind: 'trust', lines: ['One file.', 'Works offline.', 'Nothing uploaded.', 'Nothing to install.'] } },
  { id: 'close', on: 'card', seconds: 5,
    card: { kind: 'close', name: 'fmIDE', tagline: 'Draw the logic. Get the workbook.', site: SITE, note: 'Opens in any browser' } },
];


// Where each segment starts in the advert, in seconds.
function timeline(segments = SEGMENTS){
  let t = 0;
  return segments.map(s => { const r = { id: s.id, start: t, end: t + s.seconds }; t += s.seconds; return r; });
}

// Every word the advert shows, with its time in the advert: captions, and each card's words.
function shownWords(segments = SEGMENTS){
  const out = [];
  timeline(segments).forEach((tm, i) => {
    const s = segments[i];
    if(s.captions){
      s.captions.forEach((c, k) => {
        const next = s.captions[k + 1];
        out.push({ id: s.id, start: tm.start + c.at, end: next ? tm.start + next.at : tm.end, text: c.text });
      });
    } else if(s.card){
      out.push({ id: s.id, start: tm.start, end: tm.end, text: cardWords(s.card).join(' ') });
    }
  });
  // A caption carried on across a cut (the same words) is one line.
  return out.reduce((acc, w) => {
    const last = acc[acc.length - 1];
    if(last && last.text === w.text && Math.abs(last.end - w.start) < 1e-9) last.end = w.end; else acc.push(Object.assign({}, w));
    return acc;
  }, []);
}
function cardWords(c){
  if(c.kind === 'sheet') return [c.title];
  if(c.kind === 'close') return [c.name, c.tagline, c.site, c.note];
  return c.lines.slice();
}

// The captions as an .srt file (for platforms that show their own).
function captionsSrt(segments = SEGMENTS){
  const t = (s) => {
    const ms = Math.round(s * 1000);
    const p = (n, w = 2) => String(n).padStart(w, '0');
    return p(Math.floor(ms / 3600000)) + ':' + p(Math.floor(ms / 60000) % 60) + ':' + p(Math.floor(ms / 1000) % 60) + ',' + p(ms % 1000, 3);
  };
  return shownWords(segments).map((w, i) => (i + 1) + '\n' + t(w.start) + ' --> ' + t(w.end) + '\n' + w.text + '\n').join('\n');
}

// The storyboard as Markdown (written beside the video, and printed by `node tools/ad-storyboard.js`).
function storyboardMarkdown(segments = SEGMENTS){
  const sec = (s) => (Math.round(s * 10) / 10).toFixed(1).replace(/\.0$/, '') + ' s';
  const rows = timeline(segments).map((tm, i) => {
    const s = segments[i];
    const words = s.captions ? s.captions.map(c => c.text).filter((x, k, a) => a.indexOf(x) === k).join(' / ') : cardWords(s.card).join(' ');
    return '| ' + sec(tm.start) + '–' + sec(tm.end) + ' | ' + s.id + ' | ' + (s.on === 'card' ? 'card (' + s.card.kind + ')' : s.on) + ' | ' + words + ' |';
  });
  return '# fmIDE advert — storyboard\n\n' + TOTAL_SECONDS + ' seconds, no voice; the words are on screen.\n\n' +
    '| Time | Segment | On screen | Words |\n|---|---|---|---|\n' + rows.join('\n') + '\n';
}

// ---------- the pages the recorder films ----------

module.exports = { TOTAL_SECONDS, FILM, APP_SIZE, CARD_SIZE, VERTICAL, SITE, CAPTION_MAX, MODEL, SEGMENTS, PHONE, FRAME_BAND,
  timeline, shownWords, captionsSrt, storyboardMarkdown, cardPage, phoneStage, verticalFrame, CAPTION_SCRIPT, esc };
if(require.main === module) process.stdout.write(storyboardMarkdown());
