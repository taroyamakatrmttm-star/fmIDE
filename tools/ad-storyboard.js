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
// The film is 1920 × 1080. The apps are filmed on a 1024 × 576 page at 1.875×, so their words are
// large enough to read on a phone; the cards (this file's pages) on 1280 × 720 at 1.5×.
const FILM = { width: 1920, height: 1080 };
const APP_SIZE = { width: 1024, height: 576 };
const CARD_SIZE = { width: 1280, height: 720 };
const VERTICAL = { width: 1080, height: 1920 };
const SITE = 'fmide.pages.dev';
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

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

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

const COLOURS = { night: '#0f172a', night2: '#1e293b', ink: '#f8fafc', dim: '#94a3b8', teal: '#14b8a6', indigo: '#818cf8', amber: '#fbbf24' };
const FONT = 'Inter, "Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif';
const page = (body, css) => '<!doctype html><html><head><meta charset="utf-8"><style>' +
  'html,body{margin:0;height:100%;background:' + COLOURS.night + ';color:' + COLOURS.ink + ';font-family:' + FONT + ';overflow:hidden}' +
  '@keyframes up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}' +
  '@keyframes fade{from{opacity:0}to{opacity:1}}' + css + '</style></head><body>' + body + '</body></html>';

// The hook: formulas scattered and tangled, which fall away; then the line.
function hookCard(c){
  const formulas = ['=E4*E5', '=F7-F8', "='Inputs'!C12*(1+$B$3)", '=SUM(E9:H9)', '=IF(E5>0,E7/E5,0)', '=G4*G5', '=H7-H8', '=INDEX(D:D,MATCH(B7,A:A,0))', '=E5*E6', '=VLOOKUP(A4,Rates!A:C,3,0)', '=F4*F5', '=(E7-E8)/E7'];
  const bits = formulas.map((f, i) => {
    const x = 6 + (i * 37) % 80, y = 8 + (i * 53) % 78, r = ((i * 29) % 40) - 20;
    return '<span class="f" style="left:' + x + '%;top:' + y + '%;transform:rotate(' + r + 'deg);animation-delay:' + (1.2 + i * 0.05).toFixed(2) + 's">' + esc(f) + '</span>';
  }).join('');
  const lines = c.lines.map((l, i) => '<div style="animation-delay:' + (2.0 + i * 0.35).toFixed(2) + 's">' + esc(l) + '</div>').join('');
  return page('<div class="tangle">' + bits + '</div><div class="say">' + lines + '</div>',
    '.tangle{position:absolute;inset:0}' +
    '.f{position:absolute;font:500 26px ui-monospace,Menlo,Consolas,monospace;color:' + COLOURS.dim + ';opacity:.85;white-space:nowrap;animation:drop 1s ease-in forwards}' +
    '@keyframes drop{to{opacity:0;translate:0 140px}}' +
    '.say{position:absolute;inset:0;display:grid;place-content:center;text-align:center;font-weight:700;font-size:68px;line-height:1.15;letter-spacing:-.02em}' +
    '.say div{opacity:0;animation:up .6s ease-out forwards}');
}

// The workbook ExcelExporter wrote, drawn from its own cells: the grid, then one cell picked and
// its formula in the formula bar, the cells it reads lit. `sheet` comes from the real .xlsx
// (record-ad.js reads it): { name, rows: [[{ v, f }]], letters: [the column of each, from 0], pick: { r, c } }
// (r, c from 0, in rows).
function sheetCard(c, sheet){
  const cols = Math.max(...sheet.rows.map(r => r.length));
  const letter = (i) => String.fromCharCode(65 + (sheet.letters ? sheet.letters[i] : i));
  const pick = sheet.pick;
  const picked = sheet.rows[pick.r][pick.c] || {};
  const reads = new Set(String(picked.f || '').match(/\$?[A-Z]{1,2}\$?\d+/g) || []);
  const num = (v) => typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : v == null ? '' : String(v);
  let delay = 0.2;
  const head = '<tr><th></th>' + Array.from({ length: cols }, (_, i) => '<th>' + letter(i) + '</th>').join('') + '</tr>';
  const body = sheet.rows.map((row, r) => '<tr><th>' + (r + 1) + '</th>' + Array.from({ length: cols }, (_, ci) => {
    const cell = row[ci] || {};
    const ref = letter(ci) + (r + 1);   // as the formula names it
    const cls = [typeof cell.v === 'number' ? 'n' : '', cell.f ? 'f' : '', r === pick.r && ci === pick.c ? 'pick' : '', reads.has(ref) ? 'read' : ''].filter(Boolean).join(' ');
    const d = cell.v == null ? '' : ' style="animation-delay:' + (delay += 0.025).toFixed(3) + 's"';
    return '<td class="' + cls + '"><span' + d + '>' + esc(num(cell.v)) + '</span></td>';
  }).join('') + '</tr>').join('');
  return page(
    '<div class="title">' + esc(c.title) + '</div>' +
    '<div class="book"><div class="bar"><span class="ref">' + esc(letter(pick.c) + (pick.r + 1)) + '</span><span class="fx">fx</span><span class="formula">' +
      esc('=' + String(picked.f || '')).split('').map((ch, i) => '<i style="animation-delay:' + (2.0 + i * 0.06).toFixed(2) + 's">' + ch + '</i>').join('') +
    '</span></div><table>' + head + body + '</table><div class="tab">' + esc(sheet.name) + '</div></div>',
    '.title{position:absolute;top:34px;left:0;right:0;text-align:center;font-weight:700;font-size:44px;letter-spacing:-.01em;opacity:0;animation:up .5s .1s ease-out forwards}' +
    '.book{position:absolute;left:60px;right:60px;top:120px;bottom:40px;background:#fff;color:#111827;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px #0008;animation:fade .4s ease-out}' +
    '.bar{display:flex;align-items:center;gap:14px;height:50px;padding:0 16px;border-bottom:1px solid #d1d5db;font:500 22px ui-monospace,Menlo,Consolas,monospace}' +
    '.ref{width:70px;color:#374151}.fx{color:#6b7280;font-style:italic}.formula i{font-style:normal;opacity:0;animation:fade .01s forwards}' +
    'table{border-collapse:collapse;width:100%;font-size:19px}' +
    'th{background:#f3f4f6;color:#6b7280;font-weight:500;border:1px solid #e5e7eb;padding:6px 8px}' +
    'td{border:1px solid #e5e7eb;padding:7px 10px;white-space:nowrap}td.n{text-align:right;font-variant-numeric:tabular-nums}' +
    'td span{opacity:0;animation:fade .2s forwards}' +
    'td.f{color:#111827}td.pick{outline:3px solid #16a34a;outline-offset:-3px;animation:pickit .01s 1.9s backwards}' +
    '@keyframes pickit{from{outline-color:transparent}}' +
    'td.read{animation:lit .3s 2.6s forwards}@keyframes lit{to{background:#dbeafe;box-shadow:inset 0 0 0 2px #2563eb}}' +
    '.tab{position:absolute;left:0;bottom:0;padding:6px 18px;background:#f3f4f6;border-top:2px solid #16a34a;font-size:16px;color:#166534}');
}

function trustCard(c){
  const lines = c.lines.map((l, i) => '<div style="animation-delay:' + (0.2 + i * 0.55).toFixed(2) + 's"><b>✓</b>' + esc(l) + '</div>').join('');
  return page('<div class="list">' + lines + '</div>',
    '.list{position:absolute;inset:0;display:grid;place-content:center;gap:18px;font-weight:700;font-size:60px;letter-spacing:-.01em}' +
    '.list div{opacity:0;animation:up .5s ease-out forwards}.list b{color:' + COLOURS.teal + ';margin-right:24px}');
}

function closeCard(c){
  return page('<div class="mark"><div class="logo">' + esc(c.name) + '</div><div class="tag">' + esc(c.tagline) + '</div>' +
    '<div class="site">' + esc(c.site) + '</div><div class="note">' + esc(c.note) + '</div></div>',
    '.mark{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:14px}' +
    '.logo{font-weight:800;font-size:150px;letter-spacing:-.04em;background:linear-gradient(90deg,' + COLOURS.teal + ',' + COLOURS.indigo + ');-webkit-background-clip:text;background-clip:text;color:transparent;animation:pop .7s cubic-bezier(.2,1.4,.4,1) both}' +
    '@keyframes pop{from{opacity:0;transform:scale(.7)}}' +
    '.tag{font-weight:600;font-size:44px;opacity:0;animation:up .5s .6s ease-out forwards}' +
    '.site{margin-top:26px;font:600 40px ui-monospace,Menlo,Consolas,monospace;color:' + COLOURS.amber + ';opacity:0;animation:up .5s 1.2s ease-out forwards}' +
    '.note{font-size:26px;color:' + COLOURS.dim + ';opacity:0;animation:up .5s 1.5s ease-out forwards}');
}

function cardPage(c, data){
  if(c.kind === 'hook') return hookCard(c);
  if(c.kind === 'sheet') return sheetCard(c, data.sheet);
  if(c.kind === 'trust') return trustCard(c);
  if(c.kind === 'close') return closeCard(c);
  throw new Error('ad-storyboard: no card of kind ' + c.kind);
}

// The stage the viewer is filmed on (an app page, APP_SIZE): a phone held sideways (844 × 390,
// an iPhone's size).
const PHONE = { width: 844, height: 390 };
function phoneStage(src){
  return page('<div class="phone"><iframe src="' + esc(src) + '"></iframe></div>',
    'body{display:grid;place-items:center}' +
    '.phone{padding:14px;border-radius:50px;background:#05070d;box-shadow:0 0 0 3px #334155,0 30px 80px #000a;animation:fade .4s ease-out}' +
    'iframe{display:block;width:' + PHONE.width + 'px;height:' + PHONE.height + 'px;border:0;border-radius:36px;background:#fff}');
}

// The vertical cut's frame (1080 × 1920): the name above the film, the line and the site below.
// The film itself goes in the band from FRAME_BAND.top, FRAME_BAND.height high.
const FRAME_BAND = { top: 656, height: 608 };
function verticalFrame(){
  return '<!doctype html><html><head><meta charset="utf-8"><style>' +
    'html,body{margin:0;width:' + VERTICAL.width + 'px;height:' + VERTICAL.height + 'px;background:' + COLOURS.night + ';color:' + COLOURS.ink + ';font-family:' + FONT + ';overflow:hidden}' +
    '.top{position:absolute;left:0;right:0;top:300px;text-align:center;font-weight:800;font-size:130px;letter-spacing:-.04em;background:linear-gradient(90deg,' + COLOURS.teal + ',' + COLOURS.indigo + ');-webkit-background-clip:text;background-clip:text;color:transparent}' +
    '.band{position:absolute;left:0;right:0;top:' + FRAME_BAND.top + 'px;height:' + FRAME_BAND.height + 'px;background:#000}' +
    '.low{position:absolute;left:60px;right:60px;top:' + (FRAME_BAND.top + FRAME_BAND.height + 110) + 'px;text-align:center;font-weight:700;font-size:62px;line-height:1.2}' +
    '.site{position:absolute;left:0;right:0;bottom:250px;text-align:center;font:600 50px ui-monospace,Menlo,Consolas,monospace;color:' + COLOURS.amber + '}' +
    '</style></head><body><div class="top">fmIDE</div><div class="band"></div>' +
    '<div class="low">Draw the logic.<br>Get the workbook.</div><div class="site">' + esc(SITE) + '</div></body></html>';
}

// The caption drawn over the apps while filming (an init script of the recorder's own; the
// apps' pages are not changed): window.__adCaption(text) shows a line, '' hides it.
const CAPTION_SCRIPT = `(() => {
  const css = 'position:fixed;left:50%;transform:translateX(-50%);z-index:2147483646;pointer-events:none;' +
    'background:rgba(15,23,42,.92);color:#f8fafc;font:700 26px ${FONT.replace(/"/g, '\\"')};letter-spacing:-.01em;padding:14px 30px;border-radius:16px;' +
    'box-shadow:0 10px 30px rgba(0,0,0,.35);white-space:nowrap;transition:opacity .25s;opacity:0';
  window.__adCaption = (text, place) => {
    let el = document.getElementById('__adCaption');
    if(!el){ el = document.createElement('div'); el.id = '__adCaption'; el.style.cssText = css; document.body.appendChild(el); }
    el.style.top = place === 'top' ? '10px' : 'auto';
    el.style.bottom = place === 'top' ? 'auto' : '28px';
    if(text){ el.textContent = text; el.style.opacity = '1'; } else el.style.opacity = '0';
  };
})();`;

module.exports = { TOTAL_SECONDS, FILM, APP_SIZE, CARD_SIZE, VERTICAL, SITE, CAPTION_MAX, MODEL, SEGMENTS, PHONE, FRAME_BAND,
  timeline, shownWords, captionsSrt, storyboardMarkdown, cardPage, phoneStage, verticalFrame, CAPTION_SCRIPT, esc };
if(require.main === module) process.stdout.write(storyboardMarkdown());
