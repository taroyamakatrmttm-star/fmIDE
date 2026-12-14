// 104. The video links in Help (step 10, phase H4c; docs/step10-help.md). The fmIDE video course
// on YouTube (tools/course.js) is linked from the Help topics and tutorials it teaches — fmIDE's
// and fmGraph's in src/help/videos.js, ExcelExporter's in its own excel-videos.js — in the Help
// panels, the tutorials (their row in Help and their first card) and the site's /help pages.
// Only 11-character ids are kept; an episode not public yet ('' id) shows no link.
//
// In Node: the tables follow the course (titles, order; section F the same in both files), the
// ids' form, every topic, tutorial and episode named exists, every episode is linked somewhere,
// and every link is backed by the user manual — one of the episode's lessons (its `lessons`)
// names that topic or tutorial in its "In the app" line — or is one of the few in OTHERS. In
// place of the brief's fingerprint (the course is not recorded from the tutorials' steps): a
// topic or tutorial renamed, or an episode moved to another lesson, turns this red.
// In the browser: the links' words, address, new tab, and that showing them asks nothing of the network
// (fmGraph's in group 58, beside its tutorials).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { test, expect, openApp } = require('./helpers/apps');
const F = require('./helpers/fmide');
const { episodes } = require('../tools/course.js');
const { writeTables } = require('../tools/video-links.js');
const { buildHelp, loadHelpSources, videoAddress, VIDEO_ADDRESS } = require('../tools/build-help.js');

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const run = (files, names) => vm.runInContext(files.map(f => read(...f)).join('\n') + '\n;({ ' + names.join(', ') + ' })', vm.createContext({}));
const V = run([['src', 'help', 'videos.js']], ['COURSE_VIDEOS', 'VIDEO_LINKS']);
const XV = run([['src', 'excel-exporter', 'help', 'excel-videos.js']], ['EXCEL_COURSE_VIDEOS', 'EXCEL_VIDEO_LINKS']);
const FH = run([['src', 'help', 'fmide-help.js'], ['src', 'help', 'fmide-tutorials.js']], ['HELP_TOPICS', 'TUTORIALS']);
const GH = run([['src', 'help', 'fmgraph-help.js'], ['src', 'help', 'fmgraph-tutorials.js']], ['FMGRAPH_HELP_TOPICS', 'FMGRAPH_TUTORIALS']);
const EH = run([['src', 'excel-exporter', 'help', 'excel-help.js']], ['EXCEL_HELP_TOPICS']);
const EPISODES = episodes();
const ID = /^[A-Za-z0-9_-]{11}$/;

// Every link: { set, key, code } — set one of fmide, fmideTutorials, fmgraph, fmgraphTutorials, excel.
const MAPS = {
  fmide: { links: V.VIDEO_LINKS.fmide, ids: FH.HELP_TOPICS.map(t => t.id), table: V.COURSE_VIDEOS },
  fmideTutorials: { links: V.VIDEO_LINKS.fmideTutorials, ids: FH.TUTORIALS.map(t => t.id), table: V.COURSE_VIDEOS },
  fmgraph: { links: V.VIDEO_LINKS.fmgraph, ids: GH.FMGRAPH_HELP_TOPICS.map(t => t.id), table: V.COURSE_VIDEOS },
  fmgraphTutorials: { links: V.VIDEO_LINKS.fmgraphTutorials, ids: GH.FMGRAPH_TUTORIALS.map(t => t.id), table: V.COURSE_VIDEOS },
  excel: { links: XV.EXCEL_VIDEO_LINKS, ids: EH.EXCEL_HELP_TOPICS.map(t => t.id), table: XV.EXCEL_COURSE_VIDEOS },
};
const LINKS = [];
Object.entries(MAPS).forEach(([set, m]) => Object.entries(m.links).forEach(([key, codes]) => codes.forEach(code => LINKS.push({ set, key, code }))));

// The links the manual doesn't back, chosen by hand: an episode that plainly teaches the topic
// though its lesson's "In the app" line names others.
const OTHERS = [
  'fmide fmgraph G01',       // fmIDE's own fmGraph topic: the first fmGraph episode (lesson 6.1 names fmGraph's Help)
  'excel back-to-fmide F16', // Save for fmIDE, then on in fmIDE (lesson 7.5 names import-excel)
];

// Each lesson's "In the app" line → { set: Set(ids) }: the ids after "fmIDE Help", "fmGraph Help",
// "ExcelExporter Help", "Tutorial" / "fmIDE tutorial", "fmGraph tutorial".
function manualLinks(){
  const out = {};
  const dir = path.join(ROOT, 'docs', 'manual');
  for(const f of fs.readdirSync(dir).filter(f => /^\d\d-.*\.md$/.test(f))){
    let lesson = null;
    for(const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')){
      const h = /^##+\s+(?:Lesson\s+)?(\d+\.\d+)\b/.exec(line);
      if(h) lesson = h[1];
      if(!lesson || !line.includes('**In the app:**')) continue;
      const sets = out[lesson] = out[lesson] || {};
      let set = null;
      for(const m of line.matchAll(/(fmIDE Help|fmGraph Help|ExcelExporter Help|fmGraph tutorial|fmIDE tutorial|Tutorial)|`([a-z0-9-]+)`/g)){
        if(m[1]) set = { 'fmIDE Help': 'fmide', 'fmGraph Help': 'fmgraph', 'ExcelExporter Help': 'excel', 'fmGraph tutorial': 'fmgraphTutorials', 'fmIDE tutorial': 'fmideTutorials', 'Tutorial': 'fmideTutorials' }[m[1]];
        else if(set) (sets[set] = sets[set] || new Set()).add(m[2]);
      }
    }
  }
  return out;
}

test.describe('the video tables and links (Node)', () => {
  test('the tables follow the course: every episode in order with its title; section F the same in both files', () => {
    expect(() => writeTables(null, true)).not.toThrow();
    expect(Object.keys(V.COURSE_VIDEOS)).toEqual(EPISODES.map(e => e.id));
    EPISODES.forEach(e => expect(V.COURSE_VIDEOS[e.id].title, e.id).toBe(e.title));
    expect(Object.keys(XV.EXCEL_COURSE_VIDEOS)).toEqual(EPISODES.filter(e => e.section === 'F').map(e => e.id));
    Object.entries(XV.EXCEL_COURSE_VIDEOS).forEach(([code, v]) => expect(v, code).toEqual(V.COURSE_VIDEOS[code]));
  });
  test('only 11-character ids (or \'\' until public), never an address; each video once', () => {
    const ids = [];
    for(const [code, v] of Object.entries(V.COURSE_VIDEOS)){
      expect(Object.keys(v).sort(), code).toEqual(['id', 'title']);
      expect(v.id === '' || ID.test(v.id), code + ' ' + v.id).toBe(true);
      if(v.id) ids.push(v.id);
    }
    expect(new Set(ids).size).toBe(ids.length);
    for(const f of [['src', 'help', 'videos.js'], ['src', 'excel-exporter', 'help', 'excel-videos.js']]) expect(read(...f).replace(/^\s*\/\/.*$/gm, '')).not.toMatch(/https?:|youtu|www\./i); // the data, not its comments
  });
  test('every topic, tutorial and episode named exists; ExcelExporter links only its own section; every episode linked', () => {
    const problems = [];
    for(const [set, m] of Object.entries(MAPS)){
      for(const [key, codes] of Object.entries(m.links)){
        if(!m.ids.includes(key)) problems.push(set + ': no topic or tutorial ' + key);
        if(!Array.isArray(codes) || !codes.length) problems.push(set + ' ' + key + ': no episodes');
        else if(new Set(codes).size !== codes.length) problems.push(set + ' ' + key + ': an episode twice');
        (codes || []).forEach(c => { if(!Object.prototype.hasOwnProperty.call(m.table, c)) problems.push(set + ' ' + key + ': no episode ' + c + ' in its table'); });
      }
    }
    expect(problems).toEqual([]);
    const linked = new Set(LINKS.map(l => l.code));
    expect(EPISODES.filter(e => !linked.has(e.id)).map(e => e.id)).toEqual([]);
  });
  test('every link is backed by the manual (the episode\'s lessons name it under "In the app"), or is one of the few others', () => {
    const lessons = manualLinks();
    const byId = new Map(EPISODES.map(e => [e.id, e]));
    const backed = (l) => byId.get(l.code).lessons.some(n => lessons[n] && lessons[n][l.set] && lessons[n][l.set].has(l.key));
    const name = (l) => l.set + ' ' + l.key + ' ' + l.code;
    expect(LINKS.filter(l => !backed(l) && !OTHERS.includes(name(l))).map(name)).toEqual([]);
    // each of the others is still a link, and still not backed (else it leaves the list)
    expect(OTHERS.filter(o => !LINKS.some(l => name(l) === o && !backed(l)))).toEqual([]);
  });
  test('the site makes an address only from an id: the same rule as the apps', () => {
    expect(VIDEO_ADDRESS).toBe('https://www.youtube.com/watch?v=');
    expect(videoAddress('zIu5wJDJMmI')).toBe('https://www.youtube.com/watch?v=zIu5wJDJMmI');
    for(const bad of ['', 'short', 'zIu5wJDJMmI0', 'zIu5wJDJ"I>', '../../x/yyy', null, 12345678901]) expect(videoAddress(bad)).toBe('');
    const shared = read('src', 'shared', 'help-panel.js');
    expect(shared).toContain("export const VIDEO_ADDRESS = 'https://www.youtube.com/watch?v=';");
    expect(shared).toContain('/^[A-Za-z0-9_-]{11}$/.test(id) ? VIDEO_ADDRESS + id');
  });
});

// The public videos a topic or tutorial links, as the apps show them.
const shown = (table, codes) => (codes || []).filter(c => table[c] && ID.test(table[c].id));
const outside = (page) => { const asked = []; page.on('request', r => { if(!/^(file|data|blob|about):/.test(r.url())) asked.push(r.url()); }); return asked; };
async function checkLinks(box, table, codes){
  const want = shown(table, codes);
  const links = box.locator('a.help-video');
  await expect(links).toHaveCount(want.length);
  for(let i = 0; i < want.length; i++){
    const v = table[want[i]];
    expect(await links.nth(i).evaluate(a => [a.dataset.video, a.textContent, a.getAttribute('href'), a.target, a.rel]))
      .toEqual([want[i], '▶ ' + want[i] + ' ' + v.title + ' (opens YouTube)', VIDEO_ADDRESS + v.id, '_blank', 'noopener noreferrer']);
  }
  return want.length;
}

test.describe('the links in the apps', () => {
  test('fmIDE: a topic\'s videos under its summary, a tutorial\'s in its row and on its first card only; nothing asked of the network', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await F.openFmIDE(page);
    const asked = outside(page);
    await page.keyboard.press('F1');
    const row = page.locator('#helpPanel .help-tutorial[data-tutorial="first-model"]');
    expect(await checkLinks(row, V.COURSE_VIDEOS, V.VIDEO_LINKS.fmideTutorials['first-model'])).toBeGreaterThan(0);
    await page.locator('#helpPanel .help-topic-link[data-topic="first-model"]').click();
    const topic = page.locator('#helpPanel .help-topic[data-topic="first-model"]');
    expect(await checkLinks(topic, V.COURSE_VIDEOS, V.VIDEO_LINKS.fmide['first-model'])).toBe(2);
    await expect(topic.locator('.help-videos-title')).toHaveText('Watch the videos');
    // right after the summary
    expect(await topic.evaluate(t => t.querySelector('.help-summary').nextElementSibling.className)).toBe('help-videos');
    // a tutorial's first card shows its video; the next card doesn't
    await page.locator('#helpPanel .help-back').click();
    await row.locator('.help-tutorial-start').click();
    const card = page.locator('#tutorialCard');
    await expect(card).toHaveAttribute('data-tutorial', 'first-model');
    await checkLinks(card, V.COURSE_VIDEOS, V.VIDEO_LINKS.fmideTutorials['first-model']);
    await card.locator('.tutorial-next, .tutorial-skip').first().click();
    await expect(card.locator('a.help-video')).toHaveCount(0);
    expect(asked).toEqual([]);
  });
  test('fmIDE: the operators topic lists every operator episode, in order', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await F.openFmIDE(page);
    await page.keyboard.press('F1');
    await page.locator('#helpPanel .help-topic-link[data-topic="operators"]').click();
    const ops = page.locator('#helpPanel .help-topic[data-topic="operators"]');
    expect(await checkLinks(ops, V.COURSE_VIDEOS, V.VIDEO_LINKS.fmide.operators)).toBe(21);
  });
  test('ExcelExporter: its own topics link section F', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await openApp(page, 'ExcelExporter');
    const asked = outside(page);
    await page.click('#btnHelp');
    await page.locator('#helpPanel .help-topic-link[data-topic="import-excel"]').click();
    const topic = page.locator('#helpPanel .help-topic[data-topic="import-excel"]');
    expect(await checkLinks(topic, XV.EXCEL_COURSE_VIDEOS, XV.EXCEL_VIDEO_LINKS['import-excel'])).toBeGreaterThan(0);
    expect(asked).toEqual([]);
  });
  // fmGraph's links are checked in its own group, 58 (it opens fmGraph already).
  test('the showcase viewer has no video links (its Help is for visitors)', () => {
    // it shares the panel's code (videoAddress among it) but takes in no video data and gives
    // its panel no videos (read from its source, so this group never loads the built viewer)
    const dir = path.join(ROOT, 'src', 'viewer');
    const texts = [read('src', 'viewer', 'index.html')].concat(fs.readdirSync(path.join(dir, 'js')).map(f => read('src', 'viewer', 'js', f)));
    expect(texts.length).toBeGreaterThan(5);
    for(const t of texts) expect(t).not.toMatch(/videos\.js|COURSE_VIDEOS|VIDEO_LINKS/);
    expect(read('src', 'viewer', 'js', '09-help.js')).not.toMatch(/videos\s*:/);
  });
});

test.describe('the links on the site\'s help pages', () => {
  test('a topic and a tutorial page list their public videos; ExcelExporter\'s pages theirs', () => {
    const { files } = buildHelp();
    const page = (name) => files.get(name).toString('utf8');
    const links = (html) => [...html.matchAll(/<a class="video" data-video="([A-H]\d\d)" href="([^"]*)" target="_blank" rel="noopener noreferrer">([^<]*)<\/a>/g)].map(m => [m[1], m[2], m[3]]);
    const want = (table, codes) => shown(table, codes).map(c => [c, VIDEO_ADDRESS + table[c].id, '▶ ' + c + ' ' + table[c].title.replace(/&/g, '&amp;') + ' (opens YouTube)']);
    expect(links(page('help/first-model.html'))).toEqual(want(V.COURSE_VIDEOS, V.VIDEO_LINKS.fmide['first-model']));
    expect(page('help/first-model.html')).toContain('<h2>Watch the videos</h2>');
    expect(links(page('help/tutorials/to-excel.html'))).toEqual(want(V.COURSE_VIDEOS, V.VIDEO_LINKS.fmideTutorials['to-excel']));
    expect(links(page('help/excel/import-excel.html'))).toEqual(want(XV.EXCEL_COURSE_VIDEOS, XV.EXCEL_VIDEO_LINKS['import-excel']));
  });
  test('an id that is not one gives no link; a title is escaped', () => {
    const src = loadHelpSources();
    src.fmide.videos = { table: { A07: { title: '<img src=x onerror=alert(1)>', id: 'abcdefghijk' }, A08: { title: 'x', id: '"><script>' }, A09: { title: 'y', id: '' } },
      topics: { 'first-model': ['A07', 'A08', 'A09', 'Z99'] }, tutorials: {} };
    const html = buildHelp(src).files.get('help/first-model.html').toString('utf8');
    expect(html).toContain('<h2>Watch the video</h2>');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img src=x');
    expect(html.match(/class="video"/g)).toHaveLength(1);
    expect(html).not.toContain('<script>');
    // no table at all: no section
    delete src.fmide.videos;
    expect(buildHelp(src).files.get('help/first-model.html').toString('utf8')).not.toContain('class="videos"');
  });
});
