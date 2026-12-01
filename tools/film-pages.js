#!/usr/bin/env node
// The pages the films are made of (the advert, tools/ad-storyboard.js; the course,
// tools/course.js): the title cards, animated with CSS; the phone the viewer is filmed on; the
// vertical cut's frame; and the overlay drawn over the apps while filming (captions, a ring
// round what is pressed, the keys pressed). Plain pages of this tool's own: no script, nothing
// loaded from anywhere, every word escaped. Node only, no packages, no network.
'use strict';

// The film is 1920 × 1080. The apps are filmed on a 1024 × 576 page at 1.875×, so their words are
// large enough to read on a phone; the cards (this file's pages) on 1280 × 720 at 1.5×.
const FILM = { width: 1920, height: 1080 };
const APP_SIZE = { width: 1024, height: 576 };
const CARD_SIZE = { width: 1280, height: 720 };
const VERTICAL = { width: 1080, height: 1920 };
const SITE = 'fmide.pages.dev';

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const COLOURS = { night: '#0f172a', night2: '#1e293b', ink: '#f8fafc', dim: '#94a3b8', teal: '#14b8a6', indigo: '#818cf8', amber: '#fbbf24' };
const FONT = 'Inter, "Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif';
const page = (body, css) => '<!doctype html><html><head><meta charset="utf-8"><style>' +
  'html,body{margin:0;height:100%;background:' + COLOURS.night + ';color:' + COLOURS.ink + ';font-family:' + FONT + ';overflow:hidden}' +
  '@keyframes up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}' +
  '@keyframes fade{from{opacity:0}to{opacity:1}}' + css + '</style></head><body>' + body + '</body></html>';

// The hook: formulas scattered and tangled, which fall away; then the line.
function hookCard(c){
  if(c.bits === false || Array.isArray(c.bits)) return statementCard(c);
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
      Array.from('=' + String(picked.f || '')).map((ch, i) => '<i style="animation-delay:' + (2.0 + i * 0.06).toFixed(2) + 's">' + esc(ch) + '</i>').join('')   /* each letter escaped, after the split */ +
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

// ---------- the course's cards (tools/course.js) ----------

// Each section of the course has its colour; the cards take it as --accent.
const SECTION_COLOURS = { A: '#14b8a6', B: '#f59e0b', C: '#38bdf8', D: '#a78bfa', E: '#f472b6', F: '#22c55e', G: '#2dd4bf', H: '#818cf8' };
const accentOf = (c) => SECTION_COLOURS[c.section] || COLOURS.teal;
const accentCss = (c) => ':root{--accent:' + accentOf(c) + '}';

// A statement: big words, one line after another, with words to fly in behind them (`bits`, the
// pieces of the thing the episode is about: formulas, operator signs…), or none.
function statementCard(c){
  const bits = (c.bits || []).map((f, i) => {
    const x = 5 + (i * 41) % 84, y = 6 + (i * 59) % 82, r = ((i * 23) % 30) - 15;
    return '<span class="b" style="left:' + x + '%;top:' + y + '%;transform:rotate(' + r + 'deg);animation-delay:' + (0.1 + i * 0.06).toFixed(2) + 's">' + esc(f) + '</span>';
  }).join('');
  const lines = c.lines.map((l, i) => '<div' + (i === c.lines.length - 1 && c.lines.length > 1 ? ' class="last"' : '') + ' style="animation-delay:' + (0.25 + i * 0.45).toFixed(2) + 's">' + esc(l) + '</div>').join('');
  return page('<div class="bits">' + bits + '</div><div class="say">' + lines + '</div>',
    accentCss(c) +
    '.bits{position:absolute;inset:0}' +
    '.b{position:absolute;font:600 30px ui-monospace,Menlo,Consolas,monospace;color:var(--accent);opacity:0;white-space:nowrap;animation:float 3.6s ease-out forwards}' +
    '@keyframes float{0%{opacity:0;translate:0 30px}25%{opacity:.35}100%{opacity:.18;translate:0 -40px}}' +
    '.say{position:absolute;inset:0;display:grid;place-content:center;text-align:center;font-weight:800;font-size:72px;line-height:1.12;letter-spacing:-.025em;padding:0 60px}' +
    '.say div{opacity:0;animation:up .55s cubic-bezier(.2,1.2,.4,1) forwards}.say .last{color:var(--accent)}');
}

// The title sting: the series, the episode's code and its title, sliding in.
function titleCard(c){
  return page('<div class="t"><div class="badge"><span>' + esc(c.series || 'fmIDE') + '</span><b>' + esc(c.code) + '</b></div>' +
    '<div class="name">' + esc(c.title) + '</div>' + (c.part ? '<div class="part">' + esc(c.part) + '</div>' : '') + '</div><div class="bar"></div>',
    accentCss(c) +
    '.t{position:absolute;left:110px;right:110px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:22px}' +
    '.badge{display:flex;gap:14px;align-items:center;font:700 30px ' + FONT.replace(/"/g, "'") + ';opacity:0;animation:up .4s ease-out forwards}' +
    '.badge span{color:' + COLOURS.dim + '}.badge b{background:var(--accent);color:' + COLOURS.night + ';padding:4px 14px;border-radius:10px}' +
    '.name{font-weight:800;font-size:96px;letter-spacing:-.035em;line-height:1.02;opacity:0;animation:slide .55s .15s cubic-bezier(.2,1.1,.3,1) forwards}' +
    '@keyframes slide{from{opacity:0;transform:translateX(-60px)}to{opacity:1;transform:none}}' +
    '.part{font-size:30px;color:' + COLOURS.dim + ';opacity:0;animation:fade .4s .5s forwards}' +
    '.bar{position:absolute;left:0;bottom:0;height:10px;width:100%;background:var(--accent);transform-origin:left;animation:grow 1.8s ease-out both}' +
    '@keyframes grow{from{transform:scaleX(0)}}');
}

// What the episode showed: a heading and three or four ticks.
function pointsCard(c){
  const lines = c.lines.map((l, i) => '<div style="animation-delay:' + (0.35 + i * 0.45).toFixed(2) + 's"><b>✓</b>' + esc(l) + '</div>').join('');
  return page('<div class="list">' + (c.title ? '<h1>' + esc(c.title) + '</h1>' : '') + lines + '</div>',
    accentCss(c) +
    '.list{position:absolute;inset:0;display:grid;place-content:center;gap:16px;font-weight:700;font-size:50px;letter-spacing:-.01em;padding:0 80px}' +
    '.list h1{margin:0 0 14px;font-size:30px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.12em;animation:fade .3s both}' +
    '.list div{opacity:0;animation:up .45s ease-out forwards}.list b{color:var(--accent);margin-right:22px}');
}

// The next episode, and where the apps are.
function nextCard(c){
  return page('<div class="n"><div class="up">' + esc(c.label || 'Next') + '</div><div class="name">' + esc(c.title) + ' <span>→</span></div>' +
    '<div class="site">' + esc(c.site || SITE) + '</div></div>',
    accentCss(c) +
    '.n{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:18px}' +
    '.up{font:700 30px ' + FONT.replace(/"/g, "'") + ';text-transform:uppercase;letter-spacing:.16em;color:var(--accent);animation:fade .3s both}' +
    '.name{font-weight:800;font-size:80px;letter-spacing:-.03em;opacity:0;animation:up .5s .2s ease-out forwards}' +
    '.name span{display:inline-block;color:var(--accent);animation:nudge 1s .8s ease-in-out infinite}' +
    '@keyframes nudge{50%{transform:translateX(14px)}}' +
    '.site{margin-top:30px;font:600 34px ui-monospace,Menlo,Consolas,monospace;color:' + COLOURS.amber + ';opacity:0;animation:up .5s .6s ease-out forwards}');
}

// Code typing itself in an editor (for scripting: window.fm, window.fmGraph): a title and lines,
// each typed a character at a time.
function codeCard(c){
  let t = 0.4;
  const lines = c.lines.map((l) => {
    const chars = Array.from(String(l)).map((ch) => { t += 0.028; return '<i style="animation-delay:' + t.toFixed(3) + 's">' + esc(ch) + '</i>'; }).join('');
    t += 0.12;
    return '<div>' + (chars || '&nbsp;') + '</div>';
  }).join('');
  return page('<div class="ed"><div class="bar"><b></b><b></b><b></b><span>' + esc(c.title || 'Console') + '</span></div><pre>' + lines + '</pre></div>',
    accentCss(c) +
    '.ed{position:absolute;left:90px;right:90px;top:80px;bottom:80px;background:#0b1020;border-radius:16px;box-shadow:0 20px 60px #000a;overflow:hidden;animation:fade .3s}' +
    '.bar{display:flex;gap:8px;align-items:center;padding:14px 18px;background:#111827;color:' + COLOURS.dim + ';font-size:20px}.bar b{width:12px;height:12px;border-radius:50%;background:#334155}.bar span{margin-left:12px}' +
    'pre{margin:0;padding:26px 34px;font:500 25px/1.55 ui-monospace,Menlo,Consolas,monospace;color:#e2e8f0;white-space:pre-wrap}' +
    'pre i{font-style:normal;opacity:0;animation:fade .01s forwards}');
}

function cardPage(c, data){
  if(c.kind === 'hook') return hookCard(c);
  if(c.kind === 'code') return codeCard(c);
  if(c.kind === 'statement') return statementCard(c);
  if(c.kind === 'title') return titleCard(c);
  if(c.kind === 'points') return pointsCard(c);
  if(c.kind === 'next') return nextCard(c);
  if(c.kind === 'sheet') return sheetCard(c, data.sheet);
  if(c.kind === 'trust') return trustCard(c);
  if(c.kind === 'close') return closeCard(c);
  throw new Error('film-pages: no card of kind ' + c.kind);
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
    'box-shadow:0 10px 30px rgba(0,0,0,.35);white-space:nowrap;transition:opacity .25s;opacity:0;' +
    // On a narrow screen (a phone) it shrinks and wraps; on a computer it is one line as before.
    'max-width:94vw;text-align:center';
  window.__adCaption = (text, place) => {
    let el = document.getElementById('__adCaption');
    if(!el){ el = document.createElement('div'); el.id = '__adCaption'; el.style.cssText = css; document.body.appendChild(el); }
    // On a narrow screen (a phone) it shrinks and wraps; worked out each time, once the page
    // has its real width (at the start a phone's page can still be 980 wide).
    const narrow = document.documentElement.clientWidth < 600;
    el.style.whiteSpace = narrow ? 'normal' : 'nowrap';
    el.style.fontSize = narrow ? '19px' : '26px';
    el.style.padding = narrow ? '10px 16px' : '14px 30px';
    el.style.top = place === 'top' ? '10px' : 'auto';
    el.style.bottom = place === 'top' ? 'auto' : (narrow ? '70px' : '28px');   // above a phone's bottom bar
    if(text){ el.textContent = text; el.style.opacity = '1'; } else el.style.opacity = '0';
  };
})();`;

// The rest of the overlay, for the course: a ring that pulses round what is about to be pressed
// (window.__adSpot(x, y, w, h), in the page's pixels) and the keys being pressed, as keycaps
// (window.__adKeys('Ctrl+K')). The recorder's own, like the pointer; the apps are not changed.
const OVERLAY_SCRIPT = CAPTION_SCRIPT + `
(() => {
  const css = (el, t) => { el.style.cssText = t; return el; };
  window.__adSpot = (x, y, w, h) => {
    const r = css(document.createElement('div'), 'position:fixed;z-index:2147483645;pointer-events:none;border:4px solid #f59e0b;border-radius:12px;' +
      'box-shadow:0 0 0 6px rgba(245,158,11,.25);left:' + (x - 6) + 'px;top:' + (y - 6) + 'px;width:' + (w + 4) + 'px;height:' + (h + 4) + 'px;' +
      'transition:transform .35s,opacity .35s;transform:scale(1.25);opacity:0');
    document.body.appendChild(r);
    requestAnimationFrame(() => { r.style.transform = 'scale(1)'; r.style.opacity = '1'; });
    setTimeout(() => { r.style.opacity = '0'; }, 1300);
    setTimeout(() => r.remove(), 1700);
  };
  window.__adKeys = (text) => {
    let box = document.getElementById('__adKeys');
    if(!box){ box = css(document.createElement('div'), 'position:fixed;right:24px;top:50%;z-index:2147483646;pointer-events:none;display:flex;gap:8px;transition:opacity .3s'); box.id = '__adKeys'; document.body.appendChild(box); }
    box.textContent = '';
    String(text).split('+').forEach(k => {
      const cap = css(document.createElement('span'), 'font:700 30px ${FONT.replace(/"/g, '\"')};color:#0f172a;background:#f8fafc;border-radius:10px;padding:8px 16px;' +
        'box-shadow:0 5px 0 #94a3b8,0 10px 24px rgba(0,0,0,.35);min-width:28px;text-align:center');
      cap.textContent = k;
      box.appendChild(cap);
    });
    box.style.opacity = '1';
    clearTimeout(window.__adKeysT);
    window.__adKeysT = setTimeout(() => { box.style.opacity = '0'; }, 1500);
  };
})();`;

module.exports = { FILM, APP_SIZE, CARD_SIZE, VERTICAL, SITE, PHONE, FRAME_BAND, COLOURS, FONT, SECTION_COLOURS, esc, page, cardPage, phoneStage, verticalFrame, CAPTION_SCRIPT, OVERLAY_SCRIPT };
