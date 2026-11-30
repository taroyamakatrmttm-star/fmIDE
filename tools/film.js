#!/usr/bin/env node
// The filming engine shared by the advert (tools/record-ad.js) and the course
// (tools/record-course.js): a browser context that serves the four apps from apps/ and refuses
// every other request; each page filmed by the browser's own screencast (its real pixels); a
// segment filmed with its captions; a segment's clip cut at exactly its length; clips joined
// with a sound track; the vertical cut. Needs the test tooling (Playwright's Chromium) and
// ffmpeg. Nothing in the apps changes: the pointer and the overlay are init scripts of its own.
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const P = require('./film-pages.js');
const { POINTER } = require('./record-tutorials.js');

const ROOT = path.join(__dirname, '..');
const APPS = path.join(ROOT, 'apps');
const APP_FILES = ['fmIDE.html', 'ExcelExporter.html', 'fmGraph.html', 'fmViewer.html'];
const ORIGIN = 'http://local.test/';
const FILM = P.FILM;
const FPS = 30;
// Every clip is the same: 1920 × 1080, 30 frames a second, H.264, and the joined film AAC
// stereo at 48 kHz, so any clips (one episode's or many) join without being made again.
const AUDIO = ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2'];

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
  if(r.error || r.status !== 0) throw new Error('film: ffmpeg is needed to join the clips (https://ffmpeg.org; on a Mac: brew install ffmpeg). Nothing was written.');
}
function ffmpeg(args){
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y'].concat(args), { encoding: 'utf8' });
  if(r.status !== 0) throw new Error('film: ffmpeg failed: ' + (r.stderr || r.error));
}

// A browser context that films its pages, serves the apps (and the given extra pages) and
// refuses everything else. Each page is filmed from when it opens by the browser's own
// screencast (the DevTools protocol), whose frames are the page's real pixels (1920 × 1080):
// Playwright's own video records a page at its CSS size, so a 1.875× page would be soft.
// Every frame is kept as a picture with the time it came; a page sends one when it changes.
async function filmingContext(browser, tmp, extra = {}, pointer = POINTER, size = P.APP_SIZE, overlay = P.CAPTION_SCRIPT, device = null){
  // `device`: options for a tablet or a phone (touch, its own size and scale) in place of the usual page.
  const context = await browser.newContext(Object.assign({ viewport: size, deviceScaleFactor: FILM.width / size.width, acceptDownloads: true }, device || {}));
  const blocked = [];
  await context.route('**/*', (route) => {
    const url = route.request().url();
    const name = url.startsWith(ORIGIN) ? decodeURIComponent(url.slice(ORIGIN.length).split(/[?#]/)[0]) : null;
    if(name && Object.prototype.hasOwnProperty.call(extra, name)) return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: extra[name] });
    if(APP_FILES.includes(name)){
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(path.join(APPS, name)) });
    }
    blocked.push(url);
    return route.abort('blockedbyclient');
  });
  if(pointer) await context.addInitScript(pointer);
  await context.addInitScript(overlay);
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

// Films one segment on a page: its captions at their times (`seg.captions`, [{ at, text }]),
// `act(say)` done — `say(text)` shows a caption at that moment, so a caption can follow what
// happens — then held to its length. Notes when it began and what was said when. An `act` longer
// than the segment stops the recording: the times are then too short for what the apps take
// (FILM_MEASURE=1 prints each segment's time instead).
async function segment(cut, page, seg, filmOf, act){
  const said = [];
  let start = null;
  const show = (text) => page.evaluate(([t, place]) => window.__adCaption && window.__adCaption(t, place), [text, seg.captionAt || 'bottom']).catch(() => {});
  const say = (text) => { said.push({ at: start === null ? 0 : (Date.now() - start) / 1000, text }); return show(text); };
  const caps = (seg.captions || []).slice();
  if(caps.length && caps[0].at === 0) await say(caps.shift().text); else await show('');
  await page.waitForTimeout(60);              // the caption drawn before the segment begins
  start = Date.now();
  const timers = caps.map(c => setTimeout(() => say(c.text), c.at * 1000));
  try{
    if(act) await act(say);
  } finally { timers.forEach(clearTimeout); }
  const used = Date.now() - start;
  if(process.env.FILM_MEASURE || process.env.AD_MEASURE) console.log('  ' + seg.id + ': ' + (used / 1000).toFixed(2) + ' s of ' + seg.seconds);
  else if(used > seg.seconds * 1000 + 150) throw new Error('film: "' + seg.id + '" took ' + (used / 1000).toFixed(2) + ' s, more than its ' + seg.seconds + ' s');
  // Held by the clock: an act may close its own window (← Back to fmIDE closes ExcelExporter's).
  await new Promise(r => setTimeout(r, Math.max(0, start + seg.seconds * 1000 - Date.now()) + 100));
  cut[seg.id] = { film: await filmOf(page), at: start, seconds: seg.seconds, said: said.filter(w => w.at < seg.seconds) };
}

// One segment's clip: the frames shown from its start for its length, each held until the next
// came (a page sends a frame only when it changes), at FPS frames a second, 1920 × 1080 (a page
// of another shape, a phone's, kept in proportion on the films' dark background).
function writeClip(c, file, listFile){
  const end = c.at + c.seconds * 1000;
  const frames = c.film.frames;
  let first = 0;
  frames.forEach((f, i) => { if(f.at <= c.at) first = i; });
  const shown = frames.slice(first).filter((f, i) => i === 0 || f.at < end);
  if(!shown.length) throw new Error('film: nothing was filmed for a segment');
  const lines = [];
  shown.forEach((f, i) => {
    const from = Math.max(f.at, c.at);
    const to = i + 1 < shown.length ? shown[i + 1].at : end;
    lines.push("file '" + f.file.replace(/'/g, "'\\''") + "'", 'duration ' + Math.max(0.001, (to - from) / 1000).toFixed(3));
  });
  lines.push("file '" + shown[shown.length - 1].file.replace(/'/g, "'\\''") + "'");   // the concat reader's last entry
  fs.writeFileSync(listFile, lines.join('\n') + '\n');
  ffmpeg(['-f', 'concat', '-safe', '0', '-i', listFile,
    '-vf', 'fps=' + FPS + ',scale=' + FILM.width + ':' + FILM.height + ':flags=lanczos:force_original_aspect_ratio=decrease,pad=' + FILM.width + ':' + FILM.height + ':(ow-iw)/2:(oh-ih)/2:color=0x0f172a,setsar=1,tpad=stop_mode=clone:stop_duration=3,format=yuv420p',
    '-t', String(c.seconds), '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', file]);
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


// Joins clips (made by writeClip, so all alike) into one film of `seconds`, with the music laid
// under it (faded in and out) or silence, so every player finds a sound track.
function joinClips(files, out, seconds, music, tmp){
  const list = path.join(tmp, 'join-' + Date.now() + '.txt');
  fs.writeFileSync(list, files.map(f => "file '" + f.replace(/'/g, "'\\''") + "'").join('\n') + '\n');
  const silent = path.join(tmp, 'join-' + Date.now() + '.mp4');
  ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent]);
  const T = String(seconds);
  const sound = music
    ? ['-i', music, '-filter_complex', '[1:a]atrim=0:' + T + ',afade=t=in:d=0.8,afade=t=out:st=' + Math.max(0, seconds - 3) + ':d=3[a]', '-map', '0:v', '-map', '[a]']
    : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-map', '0:v', '-map', '1:a'];
  ffmpeg(['-i', silent].concat(sound, ['-t', T, '-c:v', 'copy'], AUDIO, ['-movflags', '+faststart', out]));
  fs.rmSync(silent, { force: true });
}

// The vertical cut: the film in a band of a 1080 × 1920 frame (a picture, `framePng`).
function verticalCut(framePng, film, out, seconds){
  const band = P.FRAME_BAND;
  ffmpeg(['-loop', '1', '-framerate', String(FPS), '-i', framePng, '-i', film,
    '-filter_complex', '[1:v]scale=' + P.VERTICAL.width + ':' + band.height + ':flags=lanczos[f];[0:v][f]overlay=0:' + band.top + ':shortest=1,format=yuv420p[v]',
    '-map', '[v]', '-map', '1:a', '-t', String(seconds), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', out]);
}

// An .srt file from timed lines [{ start, end, text }] (seconds).
function srtOf(lines){
  const t = (s) => {
    const ms = Math.round(s * 1000);
    const p = (n, w = 2) => String(n).padStart(w, '0');
    return p(Math.floor(ms / 3600000)) + ':' + p(Math.floor(ms / 60000) % 60) + ':' + p(Math.floor(ms / 1000) % 60) + ',' + p(ms % 1000, 3);
  };
  return lines.map((w, i) => (i + 1) + '\n' + t(w.start) + ' --> ' + t(w.end) + '\n' + w.text + '\n').join('\n');
}

module.exports = { ROOT, APPS, APP_FILES, ORIGIN, FILM, FPS, AUDIO, FRAMED_POINTER, needFfmpeg, ffmpeg, filmingContext, startFilm, segment, writeClip, joinClips, verticalCut, srtOf, dragSlider };
