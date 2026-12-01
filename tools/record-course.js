#!/usr/bin/env node
// Films the video course (tools/course.js, docs/course-brief.md) from the real apps, as the
// advert is filmed (tools/film.js): each episode's scenes in fmIDE (and the windows it opens),
// at a person's pace with the pointer, a ring round what is pressed, the keys as keycaps and
// big captions; its cards drawn by tools/film-pages.js. No network: the apps are served from
// apps/. Nothing in the apps changes. Needs the test tooling (Playwright's Chromium) and ffmpeg.
//
//   npm run record-course [-- A01 A03-A05 B …] [--out DIR] [--keep-going]
//       films those episodes (all of them without any), each into DIR/<id>/ (default
//       videos/course/, which Git ignores): <id>.mp4 (1920 × 1080), <id>.srt, <id>-script.md,
//       and clips/ with each part and parts.json, kept so episodes can be joined later
//   npm run record-course -- --join A01-A05 [--out DIR] [--name FILE] [--music FILE]
//       joins episodes already filmed into one film, without filming again: the first hook,
//       every title, scene and "you just saw", the last "next"; with FILE.srt and
//       FILE-chapters.txt (each episode's start, the form video sites read as chapters)
//
// FILM_MEASURE=1 prints how long each scene's actions take instead of stopping on one too long.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const C = require('./course.js');
const P = require('./film-pages.js');
const F = require('./film.js');
const { recordPace } = require('./record-tutorials.js');

const OUT = path.join(F.ROOT, 'videos', 'course');

// Episodes filmed on a touch screen (`device`): a tablet held sideways and a phone held upright.
// A finger leaves no pointer; each tap shows the ring (h.tap, h.hold).
const DEVICES = {
  tablet: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
};

// What an episode's scenes are given: the pages, the person's pace, and the gestures.
function helpers(page, context, P0, tmp){
  const pages = { fmIDE: page };
  // What scenes leave for the cards after them (data.sheet: the workbook ExcelExporter wrote).
  const data = {};
  const wait = (ms, pg = page) => pg.waitForTimeout(ms);
  const h = {
    page, pages, P: P0, wait, data, tmp,
    // Runs a function in fmIDE (or another page): `h.fm(() => fm.nodes())`.
    fm: (fn, arg, pg = page) => pg.evaluate(fn, arg),
    // A ring round what is about to be pressed.
    async spot(locator, pg = page){
      const b = await locator.boundingBox();
      if(b) await pg.evaluate(([x, y, w, hh]) => window.__adSpot && window.__adSpot(x, y, w, hh), [b.x, b.y, b.width, b.height]);
    },
    async click(locator, pg = page, { spot = true } = {}){
      await locator.waitFor({ state: 'visible' });
      if(spot) await h.spot(locator, pg);
      await P0.click(pg, locator);
    },
    async glide(locator, pg = page){ await locator.waitFor({ state: 'visible' }); const b = await locator.boundingBox(); await P0.glide(pg, { x: b.x + b.width / 2, y: b.y + b.height / 2 }); },
    // The keys pressed, shown as keycaps.
    async keys(combo, pg = page){
      await pg.evaluate((k) => window.__adKeys && window.__adKeys(k.replace(/ControlOrMeta/g, 'Ctrl')), combo);
      await wait(350, pg);
      await pg.keyboard.press(combo);
      await wait(300, pg);
    },
    type: (text, pg = page) => P0.type(pg, text),
    // A ribbon command, its tab chosen first when it isn't showing.
    async command(cmd, pg = page){
      let b = pg.locator(`#ribbon [data-tip-cmd="${cmd}"]:visible`).first();
      if(!await b.count()){
        const label = await pg.evaluate((cmd) => __fmIDE.getRibbonConfig().tabs.find(t => t.groups.some(g => g.items.some(i => i.cmd === cmd))).label, cmd);
        await h.click(pg.locator('.rb-tab', { hasText: new RegExp('^' + label + '$') }), pg, { spot: false });
        b = pg.locator(`#ribbon [data-tip-cmd="${cmd}"]:visible`).first();
      }
      await h.click(b, pg);
    },
    // The id of a rectangle by its name, or { op: '×' } an operator, { shift: true } a period shift.
    nodeId: (ref) => page.evaluate((ref) => {
      const list = fm.nodes();
      const n = typeof ref === 'string' ? list.find(x => (x.type === 'value') && String(x.text || '').split('\n')[0] === ref)
        : ref.op ? list.filter(x => x.type === 'operator' && x.text === ref.op).pop()
        : list.filter(x => x.type === 'periodShift').pop();
      if(!n) throw new Error('course: no node ' + JSON.stringify(ref));
      return n.id;
    }, ref),
    node: async (ref) => page.locator('#canvas .node[data-id="' + await h.nodeId(ref) + '"]'),
    // Add Rectangle, its lines typed (name, value, unit).
    async addRect(lines){
      await h.command('addRect');
      await page.locator('#canvas textarea').waitFor();
      for(let i = 0; i < lines.length; i++){
        if(i) await h.keys('Shift+Enter');
        await h.type(lines[i]);
      }
      await P0.press(page, 'Enter');
    },
    // An operator from the Insert tab's own button (Insert Operator ×, max, if…).
    async insertOp(sym){
      const id = await page.evaluate((sym) => {
        const c = fm.commands().find(c => /^insertOp\d+$/.test(c.id) && (c.label === 'Insert Operator ' + sym || c.label.startsWith('Insert Operator ' + sym + ' (')));
        return c ? c.id : null;
      }, sym);
      if(!id) throw new Error('course: no Insert Operator command for ' + sym);
      await h.command(id);
    },
    // ExcelExporter's ⬇ Generate .xlsx; the first tab's cells kept for a sheet card (data.sheet),
    // the row `name`'s first formula picked. A formula's number is fmIDE's own (Excel writes none).
    async generate(name){
      const x = pages.excel;
      await x.locator('#afterLoad').waitFor();
      if(!(await page.evaluate(() => !!window.fm).catch(() => false))){
        // ExcelExporter on its own: its numbers come from the workbook's rows as ExcelExporter
        // worked them out (none: the card shows the formulas, its cells the typed numbers).
        const [dl] = await Promise.all([x.waitForEvent('download'), h.click(x.locator('#btnGenerate'), x)]);
        const file = path.join(tmp, 'course-' + Date.now() + '.xlsx');
        await dl.saveAs(file);
        data.sheet = await require('./record-ad.js').readSheet(file, {}, name);
        return;
      }
      const [dl] = await Promise.all([x.waitForEvent('download'), h.click(x.locator('#btnGenerate'), x)]);
      const file = path.join(tmp, 'course-' + Date.now() + '.xlsx');
      await dl.saveAs(file);
      const values = await page.evaluate(() => {
        const out = {};
        fm.nodes().filter(n => n.type === 'value').forEach(n => {
          const nm = String(n.text || '').split('\n')[0];
          out[nm] = [];
          // A value that can't be worked out is kept as its error (the card shows Excel's word for it).
          for(let p = 1; p <= 60; p++){
            try{ out[nm].push(fm.getValue('#' + n.id, p)); }
            catch(e){ if(/There is no period/.test(e.message)) break; out[nm].push({ error: e.message }); }
          }
        });
        return out;
      });
      data.sheet = await require('./record-ad.js').readSheet(file, values, name);
    },
    // ExcelExporter's File → Import Excel model… with one of the manual's sample workbooks
    // (tests/fixtures/excel-import/): the menu item ringed, the file handed to it (a file
    // chooser can't be filmed), then the confirm window.
    async importWorkbook(name){
      const x = pages.excel;
      await h.click(x.locator('#menuFile'), x, { spot: false });
      const item = x.locator('#btnImportExcel');
      await h.spot(item, x); await h.glide(item, x); await wait(500, x);
      await x.keyboard.press('Escape');
      await x.locator('#excelImportInput').setInputFiles(path.join(F.ROOT, 'tests', 'fixtures', 'excel-import', name));
      await x.locator('#importModal').waitFor({ state: 'visible' });
    },
    async addOperator(sym){
      await h.command('addOperator');
      await h.click(page.locator('.op-picker button').filter({ hasText: new RegExp('^' + sym.replace(/[+*^]/g, '\\$&') + '$') }).first());
    },
    // An arrow drawn with the right button, from one box to another.
    async arrow(from, to){ await P0.drag(page, await h.node(from), await h.node(to), 'right'); },
    // Moves a node to a place on the canvas (its top-left, in the canvas's own numbers).
    async place(ref, x, y){ await page.evaluate(([id, x, y]) => fm.moveTo('#' + id, x, y), [await h.nodeId(ref), x, y]); },
    // Opens ExcelExporter or fmGraph from the ribbon; the window becomes h.pages.excel / .graph.
    async openWindow(cmd, name){
      const [w] = await Promise.all([context.waitForEvent('page'), h.command(cmd)]);
      await w.waitForLoadState();
      pages[name] = w;
      return w;
    },
    // A finger (touch episodes): a tap, a hold, a double tap on a box or point, the ring shown first.
    async finger(){ if(!h._finger) h._finger = await require(path.join(F.ROOT, 'tests', 'helpers', 'touch.js')).finger(page); return h._finger; },
    async at(target){ if(target && typeof target.boundingBox === 'function'){ const b = await target.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; } return target; },
    async ring(pt){ await page.evaluate(([x, y]) => window.__adSpot && window.__adSpot(x - 22, y - 22, 44, 44), [pt.x, pt.y]); },
    async tap(target){ const pt = await h.at(target); await h.ring(pt); await wait(250); await (await h.finger()).tap(pt); await wait(450); },
    async hold(target){ const pt = await h.at(target); await h.ring(pt); await (await h.finger()).hold(pt); await wait(400); },
    async doubleTap(target){ const pt = await h.at(target); await h.ring(pt); await (await h.finger()).doubleTap(pt); await wait(450); },
    // A box in an fmIDE window (the top one).
    dialog: () => page.locator('.modal-box').last(),
  };
  return h;
}

// fmIDE as an episode wants it before its scenes: `start` is 'sample' (the first visit: the
// sample model behind the welcome card), 'blank' (an empty document), or a function of h.
async function prepare(h, e){
  const page = h.page;
  // An episode may start in another app (`app`: 'excel', 'graph' or 'viewer'), opened on its own.
  if(e.app && e.app !== 'fmIDE'){
    const file = { excel: 'ExcelExporter.html', graph: 'fmGraph.html', viewer: 'fmViewer.html' }[e.app];
    await page.goto(F.ORIGIN + file);
    await page.waitForLoadState();
    h.pages[e.app] = page;
    if(typeof e.setup === 'function') await e.setup(h);
    await page.mouse.move(P.APP_SIZE.width / 2, P.APP_SIZE.height / 2);
    await page.waitForTimeout(500);
    return;
  }
  await page.goto(F.ORIGIN + 'fmIDE.html');
  await page.waitForFunction(() => window.fm && typeof fm.nodes === 'function');
  if(e.start !== 'sample' && !e.device){
    const welcome = page.locator('#welcomeCard .welcome-close');
    if(await welcome.count()) await welcome.click();
  }
  // A document from a file (`documentFile`, a path in the repository), as File → Open… opens it.
  if(e.documentFile){
    await page.locator('#fileInputDocument').setInputFiles(path.join(F.ROOT, e.documentFile));
    await page.waitForFunction((n) => document.title.includes(n) || fm.nodes().length > 0, path.basename(e.documentFile, '.fmide'));
    await page.waitForTimeout(500);
  }
  const doc = e.documentFile ? null : e.document || (e.start === 'sample' ? null : { name: 'My model.fmide', periods: ['Period 1'], canvas: 'Canvas 1' });
  if(doc){
    // One canvas (`canvas`, `nodes`, `edges`) or several (`canvases`: [{ name, nodes, edges }], ids c1, c2…).
    const list = doc.canvases || [{ name: doc.canvas, nodes: doc.nodes || [], edges: doc.edges || [] }];
    const file = Object.assign({ kind: 'fmIDE-workspace', version: 14, system: { kind: 'system', version: 9, periods: doc.periods,
      canvases: list.map((c, i) => ({ id: c.id || 'c' + (i + 1), name: c.name, nodes: c.nodes || [], edges: c.edges || [] })) } }, doc.extra || {});
    await page.locator('#fileInputDocument').setInputFiles({ name: doc.name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
    await page.waitForFunction(([k, n]) => fm.canvases().length === k && JSON.stringify(fm.canvases()).includes(n), [list.length, list[0].name]);
  }
  if(typeof e.setup === 'function') await e.setup(h);
  // The canvas at the episode's zoom (sections from B: 125%, so the boxes read on a phone), its
  // top-left corner in view.
  if(e.zoom && e.zoom !== 1){
    await page.evaluate((z) => {
      const v = document.getElementById('viewport');
      const now = () => parseFloat(getComputedStyle(v).getPropertyValue('--zoom')) || 1;
      for(let i = 0; i < 12 && now() < z - 0.001; i++) fm.command('zoomIn');
    }, e.zoom);
    await page.evaluate(() => { const v = document.getElementById('viewport'); v.scrollLeft = 0; v.scrollTop = 0; });
  }
  await page.mouse.move(P.APP_SIZE.width / 2, P.APP_SIZE.height / 2);
  await page.waitForTimeout(500);
}

async function filmEpisode(browser, e, out){
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fmide-course-'));
  const cut = {};
  const parts = C.partsOf(e);
  let data = {};
  const device = DEVICES[e.device] || null;
  const { context, blocked, filmOf } = await F.filmingContext(browser, tmp, {}, device ? '' : require('./record-tutorials.js').POINTER, P.APP_SIZE, P.OVERLAY_SCRIPT, device);
  try{
    const page = await context.newPage();
    const h = helpers(page, context, recordPace(), tmp);
    data = h.data;
    await prepare(h, e);
    for(const p of parts.filter(p => p.scene)){
      const pg = h.pages[p.scene.on || 'fmIDE'];
      if(!pg) throw new Error('course: ' + p.id + ' is on ' + p.scene.on + ', which no scene before it opened');
      await pg.bringToFront();
      try{
        await F.segment(cut, pg, { id: p.id, seconds: p.seconds, captions: p.scene.captions, captionAt: p.scene.captionAt }, filmOf, (say) => p.scene.act(h, say));
      } catch(err){
        // What was on screen when it failed, beside the films: DIR/<id>-failed-<page>.png.
        fs.mkdirSync(out, { recursive: true });
        for(const [name, pp] of Object.entries(h.pages)) if(!pp.isClosed()) await pp.screenshot({ path: path.join(out, p.id + '-failed-' + name + '.png') }).catch(() => {});
        throw new Error(p.id + ': ' + (err && err.message || err));
      }
    }
  } finally {
    await context.close();
  }
  if(blocked.length) throw new Error('record-course: ' + e.id + ' tried to reach the network: ' + blocked.join(', '));
  // The cards, each on its own page.
  const cards = await F.filmingContext(browser, tmp, Object.fromEntries(parts.filter(p => p.card).map(p => [p.id + '.html', P.cardPage(p.card, data)])), '', P.CARD_SIZE);
  try{
    for(const p of parts.filter(p => p.card)){
      const page = await cards.context.newPage();
      await page.goto(F.ORIGIN + p.id + '.html');
      await F.segment(cut, page, { id: p.id, seconds: p.seconds }, cards.filmOf, null);
      await page.close();
    }
  } finally { await cards.context.close(); }

  // The clips, the episode, its captions and script.
  const dir = path.join(out, e.id);
  const clips = path.join(dir, 'clips');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(clips, { recursive: true });
  const record = [];
  parts.forEach((p, i) => {
    const file = path.join(clips, String(i + 1).padStart(2, '0') + '-' + p.role + '.mp4');
    F.writeClip(cut[p.id], file, path.join(tmp, p.id + '.txt'));
    record.push({ id: p.id, role: p.role, seconds: p.seconds, file: path.basename(file), said: p.card ? [{ at: 0, text: C.cardWords(p.card).join(' ') }] : cut[p.id].said });
  });
  fs.writeFileSync(path.join(clips, 'parts.json'), JSON.stringify({ kind: 'fmIDE-course-parts', version: 1, episode: e.id, title: e.title, parts: record }, null, 1) + '\n');
  const seconds = C.secondsOf(e);
  F.joinClips(record.map(r => path.join(clips, r.file)), path.join(dir, e.id + '.mp4'), seconds, null, tmp);
  fs.writeFileSync(path.join(dir, e.id + '.srt'), F.srtOf(timedWords(record)));
  fs.writeFileSync(path.join(dir, e.id + '-script.md'), C.episodeScript(e, Object.fromEntries(record.map(r => [r.id, r.said]))));
  fs.rmSync(tmp, { recursive: true, force: true });
  return { dir, seconds, parts: record };
}

// The words on screen, timed, from the parts' records (each caption until the next, or its part's end).
function timedWords(records){
  const out = [];
  let t = 0;
  for(const r of records){
    r.said.forEach((w, i) => {
      const end = i + 1 < r.said.length ? r.said[i + 1].at : r.seconds;
      if(end > w.at) out.push({ start: t + w.at, end: t + end, text: w.text });
    });
    t += r.seconds;
  }
  return out.reduce((acc, w) => { const l = acc[acc.length - 1]; if(l && l.text === w.text && Math.abs(l.end - w.start) < 1e-6) l.end = w.end; else acc.push(Object.assign({}, w)); return acc; }, []);
}

// Joins episodes already filmed (their clips/parts.json) into one film.
function joinEpisodes(list, out, name, music){
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fmide-course-join-'));
  const keep = C.joinedParts(list);
  const files = [], records = [], chapters = [];
  let t = 0;
  for(const p of keep){
    const dir = path.join(out, p.episode.id, 'clips');
    const file = path.join(dir, 'parts.json');
    if(!fs.existsSync(file)) throw new Error('record-course: ' + p.episode.id + ' has not been filmed yet (npm run record-course -- ' + p.episode.id + ')');
    const rec = JSON.parse(fs.readFileSync(file, 'utf8')).parts.find(r => r.id === p.id);
    if(!rec) throw new Error('record-course: ' + p.episode.id + ' was filmed with other parts; film it again');
    // A chapter per episode at its title, the first at 0:00 (video sites want one there).
    if(p.role === 'title') chapters.push(C.clock(chapters.length ? t : 0) + ' ' + p.episode.id + ' ' + p.episode.title);
    files.push(path.join(dir, rec.file));
    records.push(rec);
    t += rec.seconds;
  }
  fs.mkdirSync(out, { recursive: true });
  const film = path.join(out, name + '.mp4');
  F.joinClips(files, film, Math.round(t * 1000) / 1000, music, tmp);
  fs.writeFileSync(path.join(out, name + '.srt'), F.srtOf(timedWords(records)));
  fs.writeFileSync(path.join(out, name + '-chapters.txt'), chapters.join('\n') + '\n');
  fs.rmSync(tmp, { recursive: true, force: true });
  return { film, seconds: t, chapters };
}

async function recordCourse(ids, { out = OUT, keepGoing = false } = {}){
  F.needFfmpeg();
  const list = C.select(ids);
  const { chromium } = require('@playwright/test');
  const browser = await chromium.launch();
  const done = [], failed = [];
  try{
    for(const e of list){
      process.stdout.write('filming ' + e.id + ' ' + e.title + ' … ');
      let r;
      try{ r = await filmEpisode(browser, e, out); }
      catch(err){ if(!keepGoing) throw err; console.log('FAILED: ' + String(err && err.message || err).split('\n')[0]); failed.push(e.id); continue; }
      console.log(C.clock(r.seconds) + ' → ' + path.relative(process.cwd(), path.join(r.dir, e.id + '.mp4')));
      done.push(r);
    }
  } finally { await browser.close(); }
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'course.md'), C.courseMarkdown());
  if(failed.length) throw new Error('record-course: not filmed: ' + failed.join(', '));
  return done;
}

async function main(){
  const argv = process.argv.slice(2);
  const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
  const out = path.resolve(opt('--out') || OUT);
  const music = opt('--music') ? path.resolve(opt('--music')) : null;
  const ids = argv.filter((a, i) => !a.startsWith('--') && !['--out', '--music', '--name'].includes(argv[i - 1]));
  // (--keep-going: film the rest when one fails, and name the ones that failed at the end)
  if(argv.includes('--join')){
    F.needFfmpeg();
    const list = C.select(ids);
    const name = opt('--name') || ('fmIDE-course-' + list[0].id + (list.length > 1 ? '-' + list[list.length - 1].id : ''));
    const r = joinEpisodes(list, out, name, music);
    console.log(C.clock(r.seconds) + ' → ' + path.relative(process.cwd(), r.film) + '\n' + r.chapters.join('\n'));
    return;
  }
  await recordCourse(ids, { out, keepGoing: argv.includes('--keep-going') });
}

module.exports = { recordCourse, joinEpisodes, filmEpisode, timedWords, helpers };
if(require.main === module) main().catch(e => { console.error(e && e.stack || e); process.exit(1); });
