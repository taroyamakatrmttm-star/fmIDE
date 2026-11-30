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
const { recordPace } = require('./record-tutorials.js');
const { ROOT, ORIGIN, FILM, FPS, FRAMED_POINTER, needFfmpeg, ffmpeg, filmingContext, segment, writeClip, dragSlider } = require('./film.js');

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

// Whether Excel shows a formula's result as TRUE / FALSE: AND, OR, NOT, or a comparison at its
// top level (outside any brackets).
function excelLogical(formula){
  const f = String(formula || '').trim();
  if(/^(AND|OR|NOT)\(/i.test(f)) return true;
  let depth = 0, top = '';
  for(const ch of f){ if(ch === '(') depth++; else if(ch === ')') depth--; else if(depth === 0) top += ch; }
  if(/^\(.*\)$/.test(f) && !top.trim()) return excelLogical(f.slice(1, -1));
  return /<=|>=|<>|[<>=]/.test(top);
}

// The workbook's first tab, for the card: its cells (a formula's number from fmIDE's own result
// for that row and year), and the first year's cell of `pickName` picked.
async function readSheet(file, values, pickName){
  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  // The first tab with a formula in the row named pickName (the first tab when it has one).
  const hasPick = (w) => { let found = false; w.eachRow((row) => { if(String(row.getCell(1).value || '') === pickName) for(let c = 1; c <= w.columnCount; c++){ const v = row.getCell(c).value; if(v && typeof v === 'object' && 'formula' in v) found = true; } }); return found; };
  const ws = wb.worksheets.find(hasPick) || wb.worksheets[0];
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
        let n = typeof v.result === 'number' ? v.result : values[label] ? values[label][c - firstPeriodCol] : null;
        // As Excel shows it: an error by its Excel word, a comparison or AND / OR / NOT as TRUE / FALSE.
        if(n && typeof n === 'object') n = /divid|zero|÷/i.test(String(n.error)) || /\//.test(String(v.formula)) ? '#DIV/0!' : '#N/A';
        else if(typeof n === 'number' && excelLogical(v.formula)) n = n ? 'TRUE' : 'FALSE';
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

module.exports = { recordAd, readSheet, excelLogical, FILM };
if(require.main === module) main().catch(e => { console.error(e && e.stack || e); process.exit(1); });
