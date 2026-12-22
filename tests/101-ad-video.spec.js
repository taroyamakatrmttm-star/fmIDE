// 101. The one-minute advert (docs/ad-video-brief.md; the owner's request of 29 November 2026).
// - The storyboard (tools/ad-storyboard.js), in Node: 60 s in all, every segment on a known page,
//   captions within their segment and short, the commands it presses exist in fmIDE, the
//   cards' words escaped, the cards and the stage loading nothing from anywhere, the captions
//   file in order with every word shown, the workbook card drawn from a sheet's cells.
// - The recorder (tools/record-ad.js), for real when ffmpeg is installed (skipped otherwise,
//   with a message): the film 1920 × 1080 and the vertical cut 1080 × 1920, both 60.0 s with
//   a sound track; the captions file and the storyboard beside them; fmGraph's sliders where
//   the storyboard drags them; no request to the network (the recorder stops otherwise).
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { test, expect } = require('@playwright/test');
const B = require('../tools/ad-storyboard.js');

// No trace in this file (the suite's is retain-on-failure; Playwright sets it per file, not per
// group): recording one slows every pointer move the recorder makes, and the film's segments are
// timed — "build" took 13.2–14.7 s of its 12 s with a trace, 11.0 s without (22 December 2026).
// npm run record-ad never records one.
test.use({ trace: 'off' });
const total = B.SEGMENTS.reduce((a, s) => a + s.seconds, 0);

test.describe('the storyboard', () => {
  test('60 seconds in all, each segment on a known page, ids once each', () => {
    expect(total).toBeCloseTo(B.TOTAL_SECONDS, 9);
    expect(B.TOTAL_SECONDS).toBe(60);
    const ids = B.SEGMENTS.map(s => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for(const s of B.SEGMENTS){
      expect(['card', 'fmIDE', 'ExcelExporter', 'fmGraph', 'viewer'], s.id).toContain(s.on);
      expect(s.seconds, s.id).toBeGreaterThan(0);
      expect([undefined, 'top', 'bottom'], s.id).toContain(s.captionAt);
      if(s.on === 'card') expect(['hook', 'sheet', 'trust', 'close'], s.id).toContain(s.card.kind);
      else expect(s.captions && s.captions.length, s.id + ' has captions').toBeTruthy();
    }
    const t = B.timeline();
    expect(t[0].start).toBe(0);
    expect(t[t.length - 1].end).toBeCloseTo(60, 9);
    t.forEach((x, i) => { if(i) expect(x.start).toBeCloseTo(t[i - 1].end, 9); });
  });

  test('captions: within their segment, in order, one short line each', () => {
    for(const s of B.SEGMENTS.filter(s => s.captions)){
      s.captions.forEach((c, i) => {
        expect(c.at, s.id).toBeGreaterThanOrEqual(0);
        expect(c.at, s.id).toBeLessThan(s.seconds);
        if(i) expect(c.at, s.id).toBeGreaterThan(s.captions[i - 1].at);
        expect(c.text.length, JSON.stringify(c.text)).toBeLessThanOrEqual(B.CAPTION_MAX);
        expect(c.text, s.id).not.toMatch(/\n/);
      });
    }
  });

  test('the commands it presses are fmIDE\'s, and the drags name sliders Choose for me makes', () => {
    const { commands } = require('../tools/build-help.js').loadHelpSources();
    const pressed = B.SEGMENTS.flatMap(s => s.commands || []);
    expect(pressed).toEqual(['openExcelExporter', 'openFmGraph']);
    pressed.forEach(c => expect(commands.has(c), c).toBe(true));
    const inputs = B.MODEL.rects.filter(r => r.value != null).map(r => r.name);
    B.SEGMENTS.flatMap(s => s.drags || []).forEach(d => expect(inputs).toContain(d.slider));
    // Every operator's inputs and output are rectangles of the model.
    const keys = new Set(B.MODEL.rects.map(r => r.key));
    B.MODEL.operators.forEach(o => o.from.concat(o.to).forEach(k => expect(keys.has(k), k).toBe(true)));
  });

  test('the words: no address but the site\'s, nothing the apps don\'t do promised for free', () => {
    const words = B.shownWords().map(w => w.text).join(' ');
    expect(words).not.toMatch(/@/);
    expect(words.match(/\b[a-z0-9.-]+\.(dev|com|org|io|net|app)\b/gi)).toEqual([B.SITE]);
    expect(words).not.toMatch(/\bfree\b/i); // the owner's to say (docs/ad-video-brief.md)
  });

  test('the captions file: numbered, in order, every word shown, ending at 60 s', () => {
    const srt = B.captionsSrt();
    const cues = srt.trim().split(/\n\n/).map(b => { const [n, times, ...lines] = b.split('\n'); return { n: +n, times, text: lines.join(' ') }; });
    expect(cues.map(c => c.n)).toEqual(cues.map((c, i) => i + 1));
    const ms = (t) => { const m = /^(\d\d):(\d\d):(\d\d),(\d\d\d)$/.exec(t); return ((+m[1] * 60 + +m[2]) * 60 + +m[3]) * 1000 + +m[4]; };
    let last = 0;
    for(const c of cues){
      const [a, b] = c.times.split(' --> ').map(ms);
      expect(a).toBeGreaterThanOrEqual(last);
      expect(b).toBeGreaterThan(a);
      last = b;
    }
    expect(last).toBe(60000);
    // A caption carried across a cut is one cue.
    expect(cues.filter(c => c.text === 'One click to Excel.')).toHaveLength(1);
    expect(cues.map(c => c.text).join(' ')).toBe(B.shownWords().map(w => w.text).join(' '));
  });

  const SHEET = { name: 'Shop', letters: [0, 1, 4], pick: { r: 3, c: 2 }, rows: [
    [{ v: 'Line item' }, { v: 'UOM' }, { v: '2027' }],
    [{ v: 'Revenue' }, { v: '$' }, { v: 960, f: 'E8*E9' }],
    [{ v: 'Costs' }, { v: '$' }, { v: 560, f: 'E9*E10' }],
    [{ v: 'Profit <b>' }, { v: '$' }, { v: 400, f: 'E2-E3' }],
  ] };

  test('the cards and the stage: plain pages that load nothing, their words escaped', () => {
    const pages = B.SEGMENTS.filter(s => s.on === 'card').map(s => B.cardPage(s.card, { sheet: SHEET }))
      .concat([B.phoneStage('shop.html'), B.verticalFrame()]);
    for(const html of pages){
      expect(html).toMatch(/^<!doctype html>/);
      expect(html).not.toMatch(/<script|<link|@import|url\(|https?:/i);
      expect(html).not.toMatch(/\son[a-z]+=/i);
    }
    const hook = B.cardPage({ kind: 'hook', lines: ['a <img src=x>'] });
    expect(hook).toContain('a &lt;img src=x&gt;');
    expect(hook).not.toContain('<img');
    expect(() => B.cardPage({ kind: 'nope' })).toThrow('no card of kind nope');
  });

  test('the workbook card: the cells, the picked cell\'s formula typed, the cells it reads lit', async ({ page }) => {
    await page.setContent(B.cardPage({ kind: 'sheet', title: 'Real formulas', cell: 'Profit' }, { sheet: SHEET }));
    await expect(page.locator('th')).toHaveText(['', 'A', 'B', 'E', '1', '2', '3', '4']);
    await expect(page.locator('.bar .ref')).toHaveText('E4');
    await expect(page.locator('.bar .formula')).toHaveText('=E2-E3');
    await expect(page.locator('td.pick')).toHaveText('400');
    await expect(page.locator('td.read')).toHaveText(['960', '560']);   // E2 and E3 lit
    await expect(page.locator('td', { hasText: 'Profit' })).toHaveText('Profit <b>');
    await expect(page.locator('td.n')).toHaveText(['960', '560', '400']);
    // A formula with < or > shows as written (each letter escaped once, not twice).
    await page.setContent(B.cardPage({ kind: 'sheet', title: 'x', cell: 'Flag' }, { sheet: { name: 'S', letters: [0, 4], pick: { r: 0, c: 1 }, rows: [[{ v: 'Flag' }, { v: 'TRUE', f: 'E4<=E5' }]] } }));
    await expect(page.locator('.bar .formula')).toHaveText('=E4<=E5');
  });
});

test('a workbook card shows what Excel shows: TRUE / FALSE for a comparison or AND, OR, NOT', () => {
  const { excelLogical } = require('../tools/record-ad.js');
  for(const f of ['E4=E5', 'E4<=E5', 'E4>E5', '(E4<>E5)', 'AND(E4,E5)', 'OR(E4,E5)', 'NOT(E4)']) expect(excelLogical(f), f).toBe(true);
  for(const f of ['MAX(E4,E5)', 'E4-E5', 'IF(E4>0,E5,E6)', 'ROUND(E4,E5)', 'IFERROR(E6,E7)', 'E4*(E5>0)']) expect(excelLogical(f), f).toBe(false);
});

test.describe('the recorder', () => {
  const hasFfmpeg = !spawnSync('ffmpeg', ['-hide_banner', '-version']).error;
  test('films the advert: both cuts 60 s, the captions and the storyboard, the sliders moved', async ({}, testInfo) => {
    test.skip(!hasFfmpeg, 'skipped: ffmpeg not installed (the recorder needs it to join the clips)');
    test.setTimeout(600000);
    const { recordAd } = require('../tools/record-ad.js');
    const out = testInfo.outputPath('ad');
    const r = await recordAd({ out });
    const probe = (f) => JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', f], { encoding: 'utf8' }).stdout);
    for(const [name, w, h] of [['fmIDE-ad.mp4', 1920, 1080], ['fmIDE-ad-vertical.mp4', 1080, 1920]]){
      const p = probe(path.join(out, name));
      expect(+p.format.duration, name).toBeCloseTo(60, 1);
      const v = p.streams.find(s => s.codec_type === 'video');
      expect([v.width, v.height], name).toEqual([w, h]);
      expect(p.streams.some(s => s.codec_type === 'audio'), name + ' has a sound track').toBe(true);
    }
    expect(fs.readFileSync(path.join(out, 'fmIDE-ad.srt'), 'utf8')).toBe(B.captionsSrt());
    expect(fs.readFileSync(path.join(out, 'fmIDE-ad-storyboard.md'), 'utf8')).toBe(B.storyboardMarkdown());
    // Each segment was cut at its own length, from frames its page sent while it ran.
    for(const s of B.SEGMENTS){
      expect(r.cut[s.id].seconds, s.id).toBe(s.seconds);
      expect(r.cut[s.id].frames, s.id).toBeGreaterThan(0);
    }
    // The frames are the pages' real pixels: a frame from the middle of the film is sharp
    // 1920 × 1080 (not a smaller page padded), so its right-hand edge is the app, not padding.
    const png = testInfo.outputPath('frame.png');
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', '10', '-i', path.join(out, 'fmIDE-ad.mp4'), '-frames:v', '1', '-vf', 'crop=8:8:1908:1068,scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', png]);
    const [red, green, blue] = fs.readFileSync(png);
    expect(Math.abs(red - 128) + Math.abs(green - 128) + Math.abs(blue - 128), 'the corner is not grey padding').toBeGreaterThan(30);
    // fmGraph's sliders went where the storyboard drags them (within a step).
    const graph = B.SEGMENTS.find(s => s.id === 'graph');
    for(const d of graph.drags){
      const s = r.graph.find(x => x.name === d.slider);
      expect(Math.abs(s.value - d.to), d.slider).toBeLessThanOrEqual(0.5);
    }
  });
});
