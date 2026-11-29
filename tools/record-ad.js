#!/usr/bin/env node
// The one-minute advert (docs/ad-video-brief.md), filmed from the real apps: fmIDE builds a
// small model while the pointer moves, ExcelExporter writes its workbook, fmGraph's sliders move
// its bars, and the showcase viewer runs on a phone held sideways — between title cards drawn
// by this tool's own pages (tools/ad-storyboard.js, which also holds every word on screen).
// Run it again whenever the apps' look changes. Needs the test tooling (Playwright's Chromium,
// exceljs) and ffmpeg; no network: the apps are served from apps/, and any other request stops
// the recording. Nothing in the apps changes.
//
//   npm run record-ad [-- --out DIR] [--music FILE] [--keep-clips]
//
// Into DIR (default videos/ad/, which Git ignores):
//   fmIDE-ad.mp4             1920 × 1080, 60 s, H.264 and AAC (the music, faded; silence without --music)
//   fmIDE-ad-vertical.mp4    1080 × 1920, the same film in a frame, for phone feeds
//   fmIDE-ad.srt             the words on screen, timed (for platforms that show their own captions)
//   fmIDE-ad-storyboard.md   the storyboard
//   clips/                   each segment as filmed (only with --keep-clips)
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const B = require('./ad-storyboard.js');
const { recordPace, POINTER } = require('./record-tutorials.js');

const ROOT = path.join(__dirname, '..');
const APPS = path.join(ROOT, 'apps');
const ORIGIN = 'http://local.test/';
const FILM = B.FILM;
const FPS = 30;

// The pointer for a page with the viewer in a frame: drawn once, on the top page, and moved by
// the frame's own mouse events too (the frame is the same site's).
const FRAMED_POINTER = `(() => {
  if(window.top === window){ ${POINTER} return; }
  window.addEventListener('mousemove', (e) => {
    try{
      const p = parent.document.getElementById('__recordPointer');
      const r = window.frameElement.getBoundingClientRect();
      if(p){ p.style.left = (r.left + e.clientX) + 'px'; p.style.top = (r.top + e.clientY) + 'px'; }
    }catch(err){}
  }, true);
  const press = (down) => () => { try{ const p = parent.document.getElementById('__recordPointer'); if(p) p.style.transform = down ? 'scale(.8)' : ''; }catch(err){} };
  window.addEventListener('mousedown', press(true), true);
  window.addEventListener('mouseup', press(false), true);
})();`;

function needFfmpeg(){
  const r = spawnSync('ffmpeg', ['-hide_banner', '-version'], { encoding: 'utf8' });
  if(r.error || r.status !== 0) throw new Error('record-ad: ffmpeg is needed to join the clips (https://ffmpeg.org; on a Mac: brew install ffmpeg). Nothing was written.');
}
function ffmpeg(args){
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y'].concat(args), { encoding: 'utf8' });
  if(r.status !== 0) throw new Error('record-ad: ffmpeg failed: ' + (r.stderr || r.error));
}

// A browser context that films its pages, serves the apps (and the given extra pages) and
// refuses everything else. Each page is filmed from when it opens by the browser's own
// screencast (the DevTools protocol), whose frames are the page's real pixels (1920 × 1080):
// Playwright's own video records a page at its CSS size, so a 1.875× page would be soft.
// Every frame is kept as a picture with the time it came; a page sends one when it changes.
async function filmingContext(browser, tmp, extra = {}, pointer = POINTER, size = B.APP_SIZE){
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: FILM.width / size.width, acceptDownloads: true });
  const blocked = [];
  await context.route('**/*', (route) => {
    const url = route.request().url();
    const name = url.startsWith(ORIGIN) ? decodeURIComponent(url.slice(ORIGIN.length).split(/[?#]/)[0]) : null;
    if(name && Object.prototype.hasOwnProperty.call(extra, name)) return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: extra[name] });
    if(name === 'fmIDE.html' || name === 'ExcelExporter.html' || name === 'fmGraph.html'){
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(path.join(APPS, name)) });
    }
    blocked.push(url);
    return route.abort('blockedbyclient');
  });
  if(pointer) await context.addInitScript(pointer);
  await context.addInitScript(B.CAPTION_SCRIPT);
  const films = new Map();
  context.on('page', (p) => films.set(p, startFilm(context, p, tmp)));
  return { context, blocked, filmOf: (p) => films.get(p) };
}
async function startFilm(context, page, tmp){
  const dir = fs.mkdtempSync(path.join(tmp, 'film-'));
  const frames = [];
  const session = await context.newCDPSession(page);
  session.on('Page.screencastFrame', ({ data, sessionId }) => {
    const file = path.join(dir, String(frames.length).padStart(6, '0') + '.jpg');
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    frames.push({ file, at: Date.now() });
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await session.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: FILM.width, maxHeight: FILM.height, everyNthFrame: 1 });
  return { frames };
}

// Films one segment on a page: its captions at their times, `act` done, then held to its length.
// Notes when it began (the clock's time). An `act` longer than the segment stops the recording:
// the storyboard's times are then too short for what the apps take.
async function segment(cut, page, seg, filmOf, act){
  const caps = (seg.captions || []).slice();
  const say = (text) => page.evaluate(([t, place]) => window.__adCaption && window.__adCaption(t, place), [text, seg.captionAt || 'bottom']).catch(() => {});
  if(caps.length && caps[0].at === 0) await say(caps.shift().text); else await say('');
  await page.waitForTimeout(60);              // the caption drawn before the segment begins
  const start = Date.now();
  const timers = caps.map(c => setTimeout(() => say(c.text), c.at * 1000));
  try{
    if(act) await act();
  } finally { timers.forEach(clearTimeout); }
  const used = Date.now() - start;
  if(process.env.AD_MEASURE) console.log('  ' + seg.id + ': ' + (used / 1000).toFixed(2) + ' s of ' + seg.seconds);
  else if(used > seg.seconds * 1000 + 150) throw new Error('record-ad: "' + seg.id + '" took ' + (used / 1000).toFixed(2) + ' s, more than its ' + seg.seconds + ' s');
  await page.waitForTimeout(Math.max(0, start + seg.seconds * 1000 - Date.now()) + 100);
  cut[seg.id] = { film: await filmOf(page), at: start, seconds: seg.seconds };
}

// One segment's clip: the frames shown from its start for its length, each held until the next
// came (a page sends a frame only when it changes), at FPS frames a second, 1920 × 1080.
function writeClip(c, file, listFile){
  const end = c.at + c.seconds * 1000;
  const frames = c.film.frames;
  let first = 0;
  frames.forEach((f, i) => { if(f.at <= c.at) first = i; });
  const shown = frames.slice(first).filter((f, i) => i === 0 || f.at < end);
  if(!shown.length) throw new Error('record-ad: nothing was filmed for a segment');
  const lines = [];
  shown.forEach((f, i) => {
    const from = Math.max(f.at, c.at);
    const to = i + 1 < shown.length ? shown[i + 1].at : end;
    lines.push("file '" + f.file.replace(/'/g, "'\\''") + "'", 'duration ' + Math.max(0.001, (to - from) / 1000).toFixed(3));
  });
  lines.push("file '" + shown[shown.length - 1].file.replace(/'/g, "'\\''") + "'");   // the concat reader's last entry
  fs.writeFileSync(listFile, lines.join('\n') + '\n');
  ffmpeg(['-f', 'concat', '-safe', '0', '-i', listFile,
    '-vf', 'fps=' + FPS + ',scale=' + FILM.width + ':' + FILM.height + ':flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=3,format=yuv420p',
    '-t', String(c.seconds), '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', file]);
}

const SEG = Object.fromEntries(B.SEGMENTS.map(s => [s.id, s]));

// fmIDE, its ExcelExporter window and its fmGraph window: the build, Excel and the sliders.
async function filmApps(browser, tmp, cut){
  const { expect } = require('@playwright/test');
  const { tutorialActions } = require(path.join(ROOT, 'tests', 'helpers', 'tutorial-actions.js'));
  const { context, blocked, filmOf } = await filmingContext(browser, tmp);
  const P = recordPace();
  const { command } = tutorialActions(P);
  const got = {};
  try{
    const page = await context.newPage();
    await page.goto(ORIGIN + 'fmIDE.html');
    await page.waitForFunction(() => window.fm && typeof fm.nodes === 'function');
    const welcome = page.locator('#welcomeCard .welcome-close');
    if(await welcome.count()) await welcome.click();
    const M = B.MODEL;
    // Before the film: the empty document opened (as File → Open… would), its periods, and where
    // the canvas's point 0, 0 is on screen.
    const empty = { kind: 'fmIDE-workspace', version: 14, system: { kind: 'system', version: 9, periods: M.periods,
      canvases: [{ id: 'c1', name: M.canvas, nodes: [], edges: [] }] } };
    await page.locator('#fileInputDocument').setInputFiles({ name: M.file, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(empty)) });
    await page.waitForFunction((n) => fm.canvases().length === 1 && JSON.stringify(fm.canvases()).includes(n) && fm.nodes().length === 0, M.canvas);
    const origin = await page.evaluate((M) => {
      const id = fm.createRect({ x: 0, y: 0, name: 'probe' });
      const b = document.querySelector('#canvas .node[data-id="' + id + '"]').getBoundingClientRect();
      fm.deleteNodes(id);
      return { x: b.left, y: b.top };
    }, M);
    await page.mouse.move(B.APP_SIZE.width / 2, B.APP_SIZE.height / 2);
    await page.waitForTimeout(600);

    // The build: each rectangle and operator appears where the pointer goes, then the arrows.
    await segment(cut, page, SEG.build, filmOf, async () => {
      const ids = {};
      const at = (x, y) => P.glide(page, { x: origin.x + x, y: origin.y + y });
      for(const r of M.rects){
        await at(r.x + 85, r.y + 32);
        ids[r.key] = await page.evaluate((r) => {
          const id = fm.createRect({ x: r.x, y: r.y, name: r.name, value: r.value == null ? '0' : String(r.value), uom: r.uom || '' });
          if(r.periodValues) fm.setPeriodValues(id, r.periodValues);
          return id;
        }, r);
        await page.waitForTimeout(180);
      }
      for(const o of M.operators){
        await at(o.x + 40, o.y + 40);
        ids[o.key] = await page.evaluate((o) => fm.createOperator({ x: o.x, y: o.y, op: o.op }), o);
        await page.waitForTimeout(160);
      }
      const centre = async (id) => { const b = await page.locator('#canvas .node[data-id="' + id + '"]').boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
      for(const o of M.operators){
        for(const f of o.from){
          await P.glide(page, await centre(ids[f]));
          await P.glide(page, await centre(ids[o.key]));
          await page.evaluate(([a, b]) => fm.connect(a, b), [ids[f], ids[o.key]]);
        }
        await P.glide(page, await centre(ids[o.to]));
        await page.evaluate(([a, b]) => { fm.connect(a, b); fm.evaluate(); }, [ids[o.key], ids[o.to]]);
      }
      await page.mouse.move(origin.x + 960, origin.y + 420, { steps: 12 });
      // Every year: the values change as the years go by.
      for(let i = 1; i < M.periods.length; i++){
        await page.waitForTimeout(700);
        await page.evaluate(() => fm.nextPeriod());
      }
      got.ids = ids;
    });
    // The numbers the model works out, for the workbook card (cells Excel would fill in).
    got.values = await page.evaluate((M) => Object.fromEntries(M.rects.map(r => [r.name, M.periods.map((p, i) => fm.getValue(r.name, i + 1))])), M);
    await page.evaluate(() => fm.setPeriod(1));

    // Excel: the ribbon's Open ExcelExporter, then Generate.
    let excel;
    await segment(cut, page, SEG['open-excel'], filmOf, async () => {
      [excel] = await Promise.all([page.waitForEvent('popup'), command(page, 'openExcelExporter')]);
    });
    await excel.locator('#afterLoad').waitFor();
    await segment(cut, excel, SEG.exporter, filmOf, async () => {
      await excel.waitForTimeout(700);
      const [dl] = await Promise.all([excel.waitForEvent('download'), P.click(excel, excel.locator('#btnGenerate'))]);
      got.xlsx = path.join(tmp, 'ad.xlsx');
      await dl.saveAs(got.xlsx);
    });
    await excel.close();

    // fmGraph: Choose for me makes its board (before the film), then the sliders move the bars.
    await page.evaluate(() => fm.showcaseChooseForMe());
    let graph;
    await segment(cut, page, SEG['open-graph'], filmOf, async () => {
      [graph] = await Promise.all([page.waitForEvent('popup'), command(page, 'openFmGraph')]);
    });
    await graph.waitForFunction(() => window.fmGraph && fmGraph.boards().length > 0);
    // Folded sliders, so all of them and the bars fit on the screen.
    await graph.evaluate(() => { fmGraph.setSliderLook('all', 'folded'); fmGraph.board().items.forEach(w => fmGraph.setWide(w.id, true)); });
    await graph.waitForTimeout(300);
    const sliderOf = (name) => graph.evaluate((n) => { const s = fmGraph.board().sliders.find(x => x.name === n); return { id: s.id, min: s.min, max: s.max }; }, name);
    await segment(cut, graph, SEG.graph, filmOf, async () => {
      await graph.waitForTimeout(500);
      for(const d of SEG.graph.drags){
        const s = await sliderOf(d.slider);   // by its id: each slider's rectangle list names every rectangle
        await dragSlider(graph, graph.locator('.slider-widget[data-id="' + s.id + '"]'), s, d.to, P);
        await graph.waitForTimeout(700);
      }
    });
    got.graph = await graph.evaluate(() => fmGraph.board().sliders.map(s => ({ name: s.name, value: s.value })));
    await graph.close();

    // The showcase viewer of this model (not filmed here: on its own stage).
    const made = await page.evaluate(async () => { const r = await fm.makeShowcaseViewer({ download: false }); return r.text; });
    got.viewer = made;
    await expect(page.locator('body')).toBeVisible();
  } finally {
    await context.close();                       // the videos are written when their pages close
  }
  if(blocked.length) throw new Error('record-ad: an app tried to reach the network: ' + blocked.join(', '));
  return got;
}

// Drags a slider to a value, the way a hand would: the range input of fmGraph's open slider, or
// the shared phone slider's thumb (the viewer's rows; it moves by as much as the hand does).
// `span` is the slider's { min, max }, from the app.
async function dragSlider(page, widget, span, to, P){
  const range = widget.locator('input[type="range"]');
  const native = await range.count() > 0;
  const rail = native ? range.first() : widget.locator('.ps-rail').first();
  await rail.scrollIntoViewIfNeeded();
  const box = await rail.boundingBox();
  const edge = native ? 8 : 0;                      // a range input's thumb stops half a thumb from its ends
  const xOf = (v) => box.x + edge + (box.width - 2 * edge) * (v - span.min) / (span.max - span.min);
  const y = box.y + box.height / 2;
  let from;
  if(native) from = xOf(await range.first().evaluate(el => +el.value));
  else { const t = await widget.locator('.ps-thumb').first().boundingBox(); from = t.x + t.width / 2; }
  const by = (to - span.min) / (span.max - span.min) * (box.width - 2 * edge) + box.x + edge - from - (native ? 0 : 0);
  await P.glide(page, { x: from, y });
  await page.waitForTimeout(200);
  await page.mouse.down();
  await page.mouse.move(from + by, y, { steps: 40 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  P.glide(page, { x: from + by, y });
}

// The viewer on a phone held sideways: a slider, then its Logic.
async function filmViewer(browser, tmp, cut, viewerText){
  const { context, blocked, filmOf } = await filmingContext(browser, tmp, { 'stage.html': B.phoneStage('shop.html'), 'shop.html': viewerText }, FRAMED_POINTER);
  const P = recordPace();
  try{
    const page = await context.newPage();
    await page.goto(ORIGIN + 'stage.html');
    const frame = page.frameLocator('iframe');
    await frame.locator('.slider-widget').first().waitFor();
    await page.mouse.move(B.APP_SIZE.width / 2, B.APP_SIZE.height - 60);
    await page.waitForTimeout(600);
    await segment(cut, page, SEG.viewer, filmOf, async () => {
      await page.waitForTimeout(400);
      for(const d of SEG.viewer.drags){
        const span = await page.frame({ url: /shop\.html/ }).evaluate((n) => { const s = fmViewer.board().sliders.find(x => x.name === n); return { min: s.min, max: s.max }; }, d.slider);
        await dragSlider(page, frame.locator('.slider-widget', { hasText: d.slider }).first(), span, d.to, P);
        await page.waitForTimeout(900);
      }
      await P.click(page, frame.locator('button', { hasText: /^Logic$/ }).first());
    });
  } finally {
    await context.close();
  }
  if(blocked.length) throw new Error('record-ad: the viewer tried to reach the network: ' + blocked.join(', '));
}

// A title card: its page, filmed for its length.
async function filmCard(browser, tmp, cut, seg, data){
  const { context, blocked, filmOf } = await filmingContext(browser, tmp, { 'card.html': B.cardPage(seg.card, data) }, '', B.CARD_SIZE);
  try{
    const page = await context.newPage();
    await page.goto(ORIGIN + 'card.html');
    await segment(cut, page, seg, filmOf, null);
  } finally {
    await context.close();
  }
  if(blocked.length) throw new Error('record-ad: a card tried to reach the network: ' + blocked.join(', '));
}

// The workbook's first tab, for the card: its cells (a formula's number from fmIDE's own result
// for that row and year), and the first year's cell of `pickName` picked.
async function readSheet(file, values, pickName){
  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const ws = wb.worksheets[0];
  const rows = [];
  let firstPeriodCol = null, pick = null;
  ws.eachRow({ includeEmpty: true }, (row, r) => {
    const out = [];
    for(let c = 1; c <= ws.columnCount; c++){
      const cell = row.getCell(c);
      if(cell.isMerged && cell.master !== cell){ out.push({ v: null }); continue; }   // a merged cell shows once
      const v = cell.value;
      if(v && typeof v === 'object' && 'formula' in v){
        if(firstPeriodCol === null) firstPeriodCol = c;
        const label = String(row.getCell(1).value || '');
        const n = typeof v.result === 'number' ? v.result : values[label] ? values[label][c - firstPeriodCol] : null;
        out.push({ v: n, f: v.formula });
        if(!pick && label === pickName) pick = { r: r - 1, c: c - 1 };
      } else out.push({ v: v == null ? null : typeof v === 'object' ? String(v.richText ? v.richText.map(t => t.text).join('') : '') : v });
    }
    rows[r - 1] = out;
  });
  if(!pick) throw new Error('record-ad: the workbook has no formula for ' + pickName);
  // Columns empty in every row are left out (as if hidden), the others keep their letters.
  const all = Array.from(rows, r => r || []);
  const cols = Math.max(...all.map(r => r.length));
  const keep = Array.from({ length: cols }, (_, c) => c).filter(c => all.some(r => r[c] && r[c].v != null && r[c].v !== ''));
  return { name: ws.name, rows: all.map(r => keep.map(c => r[c] || { v: null })), letters: keep, pick: { r: pick.r, c: keep.indexOf(pick.c) } };
}

async function recordAd({ out, music, keepClips } = {}){
  needFfmpeg();
  if(music && !fs.existsSync(music)) throw new Error('record-ad: no music file ' + music);
  const { chromium } = require('@playwright/test');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fmide-ad-'));
  const cut = {};
  const browser = await chromium.launch();
  let got;
  try{
    got = await filmApps(browser, tmp, cut);
    await filmViewer(browser, tmp, cut, got.viewer);
    const sheet = await readSheet(got.xlsx, got.values, SEG.sheet.card.cell);
    for(const s of B.SEGMENTS.filter(s => s.on === 'card')) await filmCard(browser, tmp, cut, s, { sheet });
    // The vertical cut's frame, as a picture.
    const ctx = await browser.newContext({ viewport: B.VERTICAL, deviceScaleFactor: 1 });
    const fp = await ctx.newPage();
    await fp.setContent(B.verticalFrame());
    await fp.screenshot({ path: path.join(tmp, 'frame.png') });
    await ctx.close();
  } finally {
    await browser.close();
  }

  // Join: each segment cut from its page's video at exactly its length, one after another.
  fs.mkdirSync(out, { recursive: true });
  const clips = path.join(tmp, 'clips');
  fs.mkdirSync(clips);
  const list = [];
  for(let i = 0; i < B.SEGMENTS.length; i++){
    const s = B.SEGMENTS[i];
    const file = path.join(clips, String(i + 1).padStart(2, '0') + '-' + s.id + '.mp4');
    writeClip(cut[s.id], file, path.join(clips, s.id + '.txt'));
    list.push("file '" + file.replace(/'/g, "'\\''") + "'");
  }
  fs.writeFileSync(path.join(clips, 'list.txt'), list.join('\n') + '\n');
  const silent = path.join(tmp, 'film.mp4');
  ffmpeg(['-f', 'concat', '-safe', '0', '-i', path.join(clips, 'list.txt'), '-c', 'copy', silent]);
  const T = String(B.TOTAL_SECONDS);
  const sound = music
    ? ['-i', music, '-filter_complex', '[1:a]atrim=0:' + T + ',afade=t=in:d=0.8,afade=t=out:st=' + (B.TOTAL_SECONDS - 3) + ':d=3[a]', '-map', '0:v', '-map', '[a]']
    : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-map', '0:v', '-map', '1:a'];
  const main = path.join(out, 'fmIDE-ad.mp4');
  ffmpeg(['-i', silent].concat(sound, ['-t', T, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', main]));
  const vertical = path.join(out, 'fmIDE-ad-vertical.mp4');
  const band = B.FRAME_BAND;
  ffmpeg(['-loop', '1', '-framerate', String(FPS), '-i', path.join(tmp, 'frame.png'), '-i', main,
    '-filter_complex', '[1:v]scale=' + B.VERTICAL.width + ':' + band.height + ':flags=lanczos[f];[0:v][f]overlay=0:' + band.top + ':shortest=1,format=yuv420p[v]',
    '-map', '[v]', '-map', '1:a', '-t', T, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', vertical]);
  fs.writeFileSync(path.join(out, 'fmIDE-ad.srt'), B.captionsSrt());
  fs.writeFileSync(path.join(out, 'fmIDE-ad-storyboard.md'), B.storyboardMarkdown());
  if(keepClips){
    const keep = path.join(out, 'clips');
    fs.rmSync(keep, { recursive: true, force: true });
    fs.mkdirSync(keep);
    fs.readdirSync(clips).filter(f => f.endsWith('.mp4')).forEach(f => fs.copyFileSync(path.join(clips, f), path.join(keep, f)));
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  return { files: [main, vertical, path.join(out, 'fmIDE-ad.srt'), path.join(out, 'fmIDE-ad-storyboard.md')], cut: Object.fromEntries(Object.entries(cut).map(([k, v]) => [k, { frames: v.film.frames.filter(f => f.at >= v.at && f.at < v.at + v.seconds * 1000).length, seconds: v.seconds }])), graph: got.graph };
}

async function main(){
  const argv = process.argv.slice(2);
  const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
  const out = path.resolve(opt('--out') || path.join(ROOT, 'videos', 'ad'));
  const music = opt('--music') ? path.resolve(opt('--music')) : null;
  process.stdout.write('recording the advert … ');
  const r = await recordAd({ out, music, keepClips: argv.includes('--keep-clips') });
  if(process.env.AD_MEASURE) console.log(JSON.stringify(r.graph));
  console.log('done:\n  ' + r.files.map(f => path.relative(process.cwd(), f)).join('\n  '));
}

module.exports = { recordAd, readSheet, FILM };
if(require.main === module) main().catch(e => { console.error(e && e.stack || e); process.exit(1); });
