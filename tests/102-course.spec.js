// 102. The video course (docs/course-brief.md; the owner's request of 29 November 2026).
// - The episodes (tools/course.js, tools/course/*.js), in Node: in order, ids once each, each
//   1–3 minutes, made of a hook, a title, its scenes, "You just saw" and "Next"; captions inside
//   their scene and short; every lesson named is the manual's; Part 1 and lessons 2.1–2.3 each
//   have an episode; every fmIDE command an episode presses exists.
// - Joining: the first hook, every title, the last "next"; choosing episodes by id, range and
//   section; the captions of parts put end to end.
// - The cards: plain pages that load nothing, their words escaped.
// - The YouTube kit (tools/course-youtube.js): every episode and the advert within YouTube's
//   limits (title, description, tags, no < or >), in its section's playlist, every lesson linked
//   to its anchor on the manual's pages; the files written, the owner's links never overwritten.
// - The recorder (tools/record-course.js), for real when ffmpeg is installed (skipped with a
//   message otherwise): one episode filmed — 1920 × 1080, its length, a sound track, its parts
//   kept with their record, captions and script — and joined on its own to the same length.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { test, expect } = require('@playwright/test');
const C = require('../tools/course.js');
const P = require('../tools/film-pages.js');

const ROOT = path.join(__dirname, '..');
const all = C.episodes();

test.describe('the episodes', () => {
  test('in order, ids once each, each 1 to 3 minutes, every part in its place', () => {
    expect(all.length).toBeGreaterThanOrEqual(11);
    const ids = all.map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(ids.slice().sort());
    for(const e of all){
      expect(e.id, e.id).toMatch(/^[A-H]\d\d$/);
      expect(e.id[0], e.id).toBe(e.section);
      const s = C.secondsOf(e);
      expect(s, e.id + ' is ' + s + ' s').toBeGreaterThanOrEqual(C.MIN_SECONDS);
      expect(s, e.id + ' is ' + s + ' s').toBeLessThanOrEqual(C.MAX_SECONDS);
      const roles = C.partsOf(e).map(p => p.role);
      expect(roles[0]).toBe('hook');
      expect(roles[1]).toBe('title');
      expect(roles.slice(-2)).toEqual(['points', 'next']);
      expect(roles.slice(2, -2).every(r => r === 'scene'), e.id).toBe(true);
      expect(e.learned.length, e.id).toBeGreaterThanOrEqual(3);
      expect(e.learned.length, e.id).toBeLessThanOrEqual(4);
      expect(e.hook.lines.length, e.id).toBeGreaterThanOrEqual(1);
      const sceneIds = e.scenes.map(x => x.id);
      expect(new Set(sceneIds).size, e.id).toBe(sceneIds.length);
      for(const x of e.scenes){
        expect(!!x.card !== (typeof x.act === 'function'), e.id + '-' + x.id + ': a card or an act').toBe(true);
        if(x.on) expect(['fmIDE', 'excel', 'graph', 'viewer', 'second'], x.id).toContain(x.on);
      }
    }
    // Each episode's "next" is the one after it; the last says the series ends.
    all.forEach((e, i) => { const n = C.partsOf(e).pop().card; expect(n.title).toBe(i + 1 < all.length ? all[i + 1].title : 'Now build yours'); });
  });

  test('captions: inside their scene, in order, one short line each; card words short too', () => {
    for(const e of all){
      for(const x of e.scenes.filter(x => x.captions)){
        expect(x.captions.length, e.id + '-' + x.id).toBeGreaterThan(0);
        expect(x.captions[0].at, e.id + '-' + x.id + ' starts with its caption').toBe(0);
        x.captions.forEach((c, i) => {
          expect(c.at).toBeLessThan(x.seconds);
          if(i) expect(c.at).toBeGreaterThan(x.captions[i - 1].at);
          expect(c.text.length, JSON.stringify(c.text)).toBeLessThanOrEqual(C.CAPTION_MAX);
        });
      }
      for(const p of C.partsOf(e).filter(p => p.card)){
        C.cardWords(p.card).forEach(w => expect(String(w).length, e.id + ' ' + JSON.stringify(w)).toBeLessThanOrEqual(46));
      }
    }
  });

  test('every lesson named is the manual\'s, and every lesson has an episode', () => {
    const contents = fs.readFileSync(path.join(ROOT, 'docs', 'manual', 'README.md'), 'utf8');
    const lessons = new Set([...contents.matchAll(/\[(\d+\.\d+) /g)].map(m => m[1]));
    expect(lessons.size).toBeGreaterThan(60);
    const covered = new Set(all.flatMap(e => e.lessons));
    covered.forEach(l => expect(lessons.has(l), 'lesson ' + l).toBe(true));
    // Every lesson of the manual has an episode: a new lesson fails here until it gets one.
    lessons.forEach(l => expect(covered.has(l), 'lesson ' + l + ' has an episode').toBe(true));
  });

  test('every operator in fmIDE\'s catalogue has an episode of its own', () => {
    const { OPERATORS: catalogue } = require('../src/shared/operators.js');
    const shown = new Set(all.filter(e => e.operator).map(e => e.operator));
    const symbols = catalogue.map(o => o.symbol);
    expect(symbols.length).toBeGreaterThanOrEqual(31);
    symbols.forEach(sym => expect(shown.has(sym), 'operator ' + sym).toBe(true));
    // Each operator episode's numbers are worked out by the shared calculation, one per year.
    const B = require('../tools/course/b-operators.js');
    for(const spec of B.OPERATORS){
      const r = B.resultsOf(spec);
      expect(r.length, spec.op).toBe(B.PERIODS.length);
      const e = all.find(x => x.operator === spec.op);
      expect(e.scenes.find(x => x.id === 'years').captions[0].text, spec.op).toBe('2027 to 2030: ' + r.map(B.fmtNum).join(', ') + '.');
    }
  });

  test('every fmIDE command an episode presses exists', () => {
    const { commands } = require('../tools/build-help.js').loadHelpSources();
    const pressed = new Set();
    for(const s of C.SECTIONS){
      const text = fs.readFileSync(path.join(ROOT, 'tools', s.file), 'utf8');
      for(const m of text.matchAll(/(?:command|openWindow)\('([A-Za-z0-9_]+)'/g)) pressed.add(m[1]);
    }
    expect(pressed.size).toBeGreaterThanOrEqual(6);
    pressed.forEach(c => expect(commands.has(c), c).toBe(true));
  });
});

test.describe('joining and choosing', () => {
  test('a joined film keeps the first hook, every title and the last next', () => {
    const list = C.select(['A01-A03']);
    expect(list.map(e => e.id)).toEqual(['A01', 'A02', 'A03']);
    const parts = C.joinedParts(list);
    expect(parts.filter(p => p.role === 'hook').map(p => p.episode.id)).toEqual(['A01']);
    expect(parts.filter(p => p.role === 'title').map(p => p.episode.id)).toEqual(['A01', 'A02', 'A03']);
    expect(parts.filter(p => p.role === 'points')).toHaveLength(3);
    expect(parts.filter(p => p.role === 'next').map(p => p.episode.id)).toEqual(['A03']);
    const seconds = parts.reduce((a, p) => a + p.seconds, 0);
    const each = list.reduce((a, e) => a + C.secondsOf(e), 0);
    expect(seconds).toBeCloseTo(each - 2 * (C.CARD_SECONDS.hook + C.CARD_SECONDS.next), 9);
    // One episode joined alone is the whole episode.
    expect(C.joinedParts([all[0]]).map(p => p.id)).toEqual(C.partsOf(all[0]).map(p => p.id));
  });

  test('episodes chosen by id, range, section or all; a wrong one is named', () => {
    expect(C.select(['A03']).map(e => e.id)).toEqual(['A03']);
    expect(C.select(['A']).length).toBe(all.filter(e => e.section === 'A').length);
    expect(C.select([]).length).toBe(all.length);
    expect(C.select(['A05', 'A02']).map(e => e.id)).toEqual(['A02', 'A05']);   // in the course's order
    expect(() => C.select(['A99'])).toThrow('no episode A99');
    expect(() => C.select(['A05-A02'])).toThrow('no episodes A05-A02');
    expect(() => C.select(['Z'])).toThrow('no section Z');
  });

  test('the captions of parts, end to end: each until the next, a line carried on once', () => {
    const { timedWords } = require('../tools/record-course.js');
    const w = timedWords([
      { seconds: 3, said: [{ at: 0, text: 'Hook' }] },
      { seconds: 10, said: [{ at: 0, text: 'One' }, { at: 4, text: 'Two' }] },
      { seconds: 5, said: [{ at: 0, text: 'Two' }] },
    ]);
    expect(w).toEqual([{ start: 0, end: 3, text: 'Hook' }, { start: 3, end: 7, text: 'One' }, { start: 7, end: 18, text: 'Two' }]);
    expect(require('../tools/film.js').srtOf(w)).toBe('1\n00:00:00,000 --> 00:00:03,000\nHook\n\n2\n00:00:03,000 --> 00:00:07,000\nOne\n\n3\n00:00:07,000 --> 00:00:18,000\nTwo\n');
  });

  test('the course list: every episode with its length, and the total', () => {
    const md = C.courseMarkdown();
    expect(md).toContain('# The fmIDE video course');
    expect(md).toContain('| A01 | ' + all[0].title + ' | ' + C.clock(C.secondsOf(all[0])) + ' |');
    expect(md).toContain(all.length + ' episodes');
  });
});

test('the cards: plain pages that load nothing, their words escaped', () => {
  for(const e of all){
    for(const p of C.partsOf(e).filter(p => p.card)){
      // A sheet card is drawn from a workbook's cells: a small one stands in for it here.
      const html = P.cardPage(p.card, { sheet: { name: 'Model', letters: [0, 4], pick: { r: 1, c: 1 }, rows: [[{ v: 'Line item' }, { v: '2027' }], [{ v: p.card.cell || 'Row' }, { v: 1, f: 'E1+0' }]] } });
      expect(html).toMatch(/^<!doctype html>/);
      expect(html, p.id).not.toMatch(/<script|<link|@import|url\(|https?:/i);
      expect(html, p.id).not.toMatch(/\son[a-z]+=/i);
    }
  }
  const t = P.cardPage({ kind: 'title', section: 'A', code: 'A01', title: '<b>x</b>', part: 'a & b' });
  expect(t).toContain('&lt;b&gt;x&lt;/b&gt;');
  expect(t).toContain('a &amp; b');
  expect(P.cardPage({ kind: 'points', section: 'Q', lines: ['<i>'] })).toContain('&lt;i&gt;');
  expect(P.cardPage({ kind: 'next', title: '"q"' })).toContain('&quot;q&quot;');
});

test.describe('the YouTube kit', () => {
  const Y = require('../tools/course-youtube.js');
  test('every video within YouTube\'s limits, in its playlist, its lessons linked', () => {
    const k = Y.kit();
    expect(Y.problems(k)).toEqual([]);
    expect(k.episodes.map(x => x.id)).toEqual(all.map(e => e.id));
    expect(k.playlists.map(p => p.section)).toEqual(C.SECTIONS.map(s => s.id));
    expect(k.playlists.flatMap(p => p.episodes)).toEqual(all.map(e => e.id));
    // A sign YouTube refuses is written as its wide form; the words are otherwise the episode's.
    const lt = k.episodes.find(x => x.title.includes('＜'));
    expect(lt, 'an operator with < in its title').toBeTruthy();
    expect(Y.tube('A <= B, C > D')).toBe('A ＜= B, C ＞ D');
    // Each lesson's link is a manual page and an anchor that page has.
    for(const [n, l] of Object.entries(k.lessons)){
      expect(l.anchor, n).toMatch(/^[a-z0-9-]+$/);
      const text = fs.readFileSync(path.join(ROOT, 'docs', 'manual', l.page + '.md'), 'utf8');
      expect(text, n).toContain('<a id="' + l.anchor + '"></a>\n## Lesson ' + n + ' — ');
    }
    expect(Object.keys(k.lessons).sort()).toEqual([...new Set(all.flatMap(e => e.lessons))].sort());
    // A word YouTube or the owner would object to is caught.
    const bad = JSON.parse(JSON.stringify(k));
    bad.episodes[0].title = 'x'.repeat(101);
    bad.episodes[1].description += ' <b>';
    bad.episodes[2].description += ' free';
    expect(Y.problems(bad)).toEqual([all[0].id + ': the title is over 100 characters', all[1].id + ': < or > (YouTube refuses them)',
      all[2].id + ': says “free” (the owner’s to say; fmGraph’s Free chart is fine)']);
  });

  test('writes a text per video, the upload list and the links file, never overwriting the links', ({}, testInfo) => {
    const out = testInfo.outputPath('youtube');
    const r = Y.writeKit(out);
    expect(r).toMatchObject({ videos: all.length + 2, playlists: C.SECTIONS.length });
    const a03 = fs.readFileSync(path.join(out, 'A03.txt'), 'utf8');
    expect(a03.split('\n')[0]).toBe('A03 ' + all.find(e => e.id === 'A03').title + ' · fmIDE course');
    expect(a03).toContain('Playlist: fmIDE course A — Start here');
    expect(a03).toContain('Captions: A03/A03.srt');
    const csv = fs.readFileSync(path.join(out, 'upload-list.csv'), 'utf8');
    expect(csv.trim().split('\r\n')).toHaveLength(all.length + 3);
    fs.writeFileSync(path.join(out, 'video-ids.csv'), 'mine');
    Y.writeKit(out);
    expect(fs.readFileSync(path.join(out, 'video-ids.csv'), 'utf8')).toBe('mine');
  });
});

test.describe('the recorder', () => {
  const hasFfmpeg = !spawnSync('ffmpeg', ['-hide_banner', '-version']).error;
  test('films one episode and joins it: its length, 1920 × 1080, its parts and captions', async ({}, testInfo) => {
    test.skip(!hasFfmpeg, 'skipped: ffmpeg not installed (the recorder needs it to make the clips)');
    test.setTimeout(400000);
    const R = require('../tools/record-course.js');
    const out = testInfo.outputPath('course');
    const [r] = await R.recordCourse(['A03'], { out });
    const e = all.find(x => x.id === 'A03');
    const probe = (f) => JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', f], { encoding: 'utf8' }).stdout);
    const film = probe(path.join(out, 'A03', 'A03.mp4'));
    expect(+film.format.duration).toBeCloseTo(C.secondsOf(e), 1);
    expect(film.streams.filter(s => s.codec_type === 'video').map(s => [s.width, s.height])).toEqual([[1920, 1080]]);
    expect(film.streams.some(s => s.codec_type === 'audio')).toBe(true);
    const rec = JSON.parse(fs.readFileSync(path.join(out, 'A03', 'clips', 'parts.json'), 'utf8'));
    expect(rec.kind).toBe('fmIDE-course-parts');
    expect(rec.parts.map(p => p.id)).toEqual(C.partsOf(e).map(p => p.id));
    rec.parts.forEach(p => expect(fs.existsSync(path.join(out, 'A03', 'clips', p.file)), p.file).toBe(true));
    // Each scene said its first caption, and its captions came in their order.
    for(const p of C.partsOf(e).filter(p => p.scene)){
      const said = rec.parts.find(x => x.id === p.id).said.map(w => w.text);
      expect(said, p.id).toEqual(p.scene.captions.map(c => c.text));
    }
    const srt = fs.readFileSync(path.join(out, 'A03', 'A03.srt'), 'utf8');
    expect(srt).toContain(e.scenes[0].captions[0].text);
    expect(fs.readFileSync(path.join(out, 'A03', 'A03-script.md'), 'utf8')).toContain('# A03 — ' + e.title);
    expect(fs.existsSync(path.join(out, 'course.md'))).toBe(true);
    // Joined on its own: the same length, its chapter at 0:00.
    const j = R.joinEpisodes([e], out, 'joined', null);
    expect(+probe(j.film).format.duration).toBeCloseTo(C.secondsOf(e), 1);
    expect(j.chapters).toEqual(['0:00 A03 ' + e.title]);
    expect(r.seconds).toBe(C.secondsOf(e));
  });
});
