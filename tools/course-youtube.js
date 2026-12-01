#!/usr/bin/env node
// The video course's YouTube kit (docs/course-brief.md, "Publishing on YouTube"): everything the
// owner pastes into YouTube Studio for each episode — its title, description and tags, which
// playlist it goes in, the file and the captions to upload — worked out from the episodes
// themselves (tools/course.js), so the words match the films. The owner uploads; nothing here
// connects to YouTube or anywhere else.
//
//   npm run course-youtube                 writes videos/course/youtube/ (beside the films)
//   npm run course-youtube -- --out DIR    somewhere else
//
// YouTube's rules, kept here and checked by test group 102: a title at most 100 characters, a
// description at most 5000, tags at most 500 characters in all, and no < or > in a title or a
// description (YouTube refuses them; the operators' signs are written as ＜ and ＞).
//
// Node only, no packages, no network.
'use strict';

const fs = require('fs');
const path = require('path');
const C = require('./course.js');
const { SITE } = require('./film-pages.js');

const ROOT = path.join(__dirname, '..');
const MANUAL = path.join(ROOT, 'docs', 'manual');
const TITLE_MAX = 100, DESCRIPTION_MAX = 5000, TAGS_MAX = 500;
const URL = 'https://' + SITE;

const SECTION_ABOUT = {
  A: 'Start here: the four apps, finding any command, saving, and your first model with periods and period shifts.',
  B: 'Every operator, one episode each: what it does, the catch, and the real Excel formula it becomes.',
  C: 'Building bigger: canvases, blocks, links, number formats and layouts, on a computer, a tablet and a phone.',
  D: 'Reusing your work: templates, recipes, functions, format presets and library packs.',
  E: 'Macros and scripting: recording, replaying and scripting fmIDE with window.fm.',
  F: 'ExcelExporter: a live-formula workbook from your model, your Excel style, scenarios, sensitivity, and importing an Excel model.',
  G: 'fmGraph: bars, sliders, scenarios, goal seek, Tornado and Spider charts — see how a value moves the model.',
  H: 'fmShowcase: a read-only viewer of your model to show and teach, with Excel inside, many at once, and a gallery.',
};
const ABOUT = 'fmIDE draws a financial model as a picture of its logic and turns it into a live-formula Excel workbook. It opens in any browser, works offline, and nothing is uploaded.';
const BASE_TAGS = ['fmIDE', 'financial modelling', 'financial modeling', 'Excel', 'spreadsheet', 'financial model'];
const SECTION_TAGS = {
  A: ['getting started', 'tutorial'], B: ['Excel formulas', 'operators'], C: ['model building'],
  D: ['templates', 'reuse'], E: ['macros', 'JavaScript'], F: ['ExcelExporter', 'Excel export', 'scenarios'],
  G: ['fmGraph', 'sensitivity analysis', 'charts'], H: ['fmShowcase', 'teaching', 'dashboard'],
};

// YouTube refuses < and > in titles and descriptions.
const tube = (s) => String(s).replace(/</g, '＜').replace(/>/g, '＞');

// Every manual lesson: { '2.4': { title, page, anchor, url } }, from the lesson headings and the
// anchor line before each (as tools/build-manual.js publishes them at /manual/<file>#<anchor>).
function manualLessons(dir = MANUAL){
  const out = {};
  for(const f of fs.readdirSync(dir).filter(f => /^\d\d-.*\.md$/.test(f)).sort()){
    const page = f.replace(/\.md$/, '');
    let anchor = null;
    for(const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')){
      const a = /^<a id="([a-z0-9-]+)"><\/a>\s*$/.exec(line);
      if(a){ anchor = a[1]; continue; }
      const m = /^## Lesson (\d+\.\d+) — (.+?)\s*$/.exec(line);
      if(m) out[m[1]] = { title: m[2], page, anchor, url: URL + '/manual/' + page + (anchor ? '#' + anchor : '') };
      if(line.trim()) anchor = null;   // the anchor line stands right before its heading
    }
  }
  return out;
}

const playlistOf = (sectionId) => { const s = C.SECTIONS.find(x => x.id === sectionId); return 'fmIDE course ' + s.id + ' — ' + s.name; };

// One episode's YouTube entry.
function entry(e, lessons, all){
  const inSection = all.filter(x => x.section === e.section);
  const title = tube(e.id + ' ' + e.title + ' · fmIDE course');
  const lines = [
    e.hook.lines.join(' '),
    '',
    'Episode ' + e.id + ' of the fmIDE video course — section ' + e.section + ', ' + e.sectionName + ' (' + (inSection.indexOf(e) + 1) + ' of ' + inSection.length + '). ' + C.clock(C.secondsOf(e)) + '.',
    '',
    'You’ll see:',
  ].concat(e.learned.map(l => '• ' + l), ['', 'In the manual:'],
    e.lessons.map(n => { const l = lessons[n]; return l ? 'Lesson ' + n + ' — ' + l.title + ': ' + l.url : 'Lesson ' + n; }),
    [''],
    e.next ? ['Next: ' + e.next.id + ' ' + e.next.title] : ['That’s the whole course — now build yours.'],
    ['', ABOUT, 'Try it: ' + URL, 'Help: ' + URL + '/help', 'The manual: ' + URL + '/manual/', '', '#fmIDE #FinancialModelling #Excel']);
  const tags = [...new Set(BASE_TAGS.concat(SECTION_TAGS[e.section] || []))];
  return {
    id: e.id, section: e.section, title, playlist: playlistOf(e.section),
    file: e.id + '/' + e.id + '.mp4', captions: e.id + '/' + e.id + '.srt',
    description: tube(lines.join('\n')), tags,
  };
}

// The advert: a normal video and the vertical cut as a Short.
function advertEntries(){
  const description = tube(['Draw the logic. Get the workbook.', '', ABOUT, '', 'The video course, from the first model to every operator: see the playlists on this channel.', 'Try it: ' + URL, '', '#fmIDE #FinancialModelling #Excel'].join('\n'));
  return [
    { id: 'ad', title: 'fmIDE in one minute: draw the logic, get the workbook', playlist: null, file: '../ad/fmIDE-ad.mp4', captions: '../ad/fmIDE-ad.srt', description, tags: BASE_TAGS },
    { id: 'ad-short', title: 'fmIDE in one minute #Shorts', playlist: null, file: '../ad/fmIDE-ad-vertical.mp4', captions: '../ad/fmIDE-ad.srt', description, tags: BASE_TAGS },
  ];
}

function kit(){
  const all = C.episodes();
  const lessons = manualLessons();
  const episodes = all.map(e => entry(e, lessons, all));
  const playlists = C.SECTIONS.map(s => ({ section: s.id, title: playlistOf(s.id), description: tube(SECTION_ABOUT[s.id] + ' ' + ABOUT + ' ' + URL), episodes: episodes.filter(x => x.section === s.id).map(x => x.id) }));
  return { advert: advertEntries(), episodes, playlists, lessons };
}

// The problems YouTube would refuse, or that would mislead: [] when all is well.
function problems(k = kit()){
  const out = [];
  for(const x of k.advert.concat(k.episodes)){
    if(x.title.length > TITLE_MAX) out.push(x.id + ': the title is over ' + TITLE_MAX + ' characters');
    if(x.description.length > DESCRIPTION_MAX) out.push(x.id + ': the description is over ' + DESCRIPTION_MAX + ' characters');
    if(/[<>]/.test(x.title + x.description)) out.push(x.id + ': < or > (YouTube refuses them)');
    if(x.tags.join(',').length > TAGS_MAX) out.push(x.id + ': the tags are over ' + TAGS_MAX + ' characters');
    if(/\bfree\b(?! chart)/i.test(x.title + x.description)) out.push(x.id + ': says “free” (the owner’s to say; fmGraph’s Free chart is fine)');
  }
  for(const e of C.episodes()) e.lessons.forEach(n => { if(!k.lessons[n]) out.push(e.id + ': no lesson ' + n + ' in the manual'); });
  for(const p of k.playlists) if(p.title.length > 150) out.push(p.section + ': the playlist title is too long');
  return out;
}

const csvCell = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';

function readme(k){
  return [
    '# Uploading the fmIDE course to YouTube',
    '',
    'Made by `npm run course-youtube` from the episodes. Paths are from `videos/course/`.',
    '',
    '## Once, in YouTube Studio',
    '',
    '1. **Settings → Upload defaults**: Visibility **Unlisted** (until the rename; then Public), Category **Education**, Language **English**, Caption certification **This content has never aired on television in the U.S.**, Comments as you like.',
    '2. **Audience**: not made for kids.',
    '3. **Playlists**: make the eight below (Content → Playlists → New playlist), in this order, each with its description.',
    '',
    '## Each video (upload-list.csv has them in order)',
    '',
    '1. Upload the `.mp4`; paste the title and description from its `.txt` file.',
    '2. Playlist: the one named in the `.txt`.',
    '3. Tags: Show more → Tags, paste the Tags line.',
    '4. Subtitles: Add → Upload file → With timing → its `.srt`.',
    '5. After uploading, copy the video’s link into `video-ids.csv` (the Help links, H4c, are made from it).',
    '',
    'A new channel may only upload so many a day; upload a section at a time.',
    '',
    '## The advert',
    '',
    k.advert.map(a => '- `' + a.file + '`: ' + a.title).join('\n'),
    '',
    '## The playlists',
    '',
    k.playlists.map(p => '### ' + p.title + '\n\n' + p.description + '\n\n' + p.episodes.length + ' episodes: ' + p.episodes.join(', ')).join('\n\n'),
    '',
  ].join('\n');
}

function writeKit(out){
  const k = kit();
  const bad = problems(k);
  if(bad.length) throw new Error('course-youtube:\n' + bad.join('\n'));
  fs.mkdirSync(out, { recursive: true });
  const text = (x) => [x.title, '', x.description, '', 'Playlist: ' + (x.playlist || '(none)'), 'Tags: ' + x.tags.join(', '), 'File: ' + x.file, 'Captions: ' + x.captions, ''].join('\n');
  for(const x of k.advert.concat(k.episodes)) fs.writeFileSync(path.join(out, x.id + '.txt'), text(x));
  const rows = [['order', 'id', 'file', 'captions', 'playlist', 'title', 'tags']]
    .concat(k.advert.concat(k.episodes).map((x, i) => [i + 1, x.id, x.file, x.captions, x.playlist || '', x.title, x.tags.join(', ')]));
  fs.writeFileSync(path.join(out, 'upload-list.csv'), '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n');
  const ids = path.join(out, 'video-ids.csv');
  if(!fs.existsSync(ids)) fs.writeFileSync(ids, '﻿' + [['id', 'title', 'youtube link']].concat(k.advert.concat(k.episodes).map(x => [x.id, x.title, ''])).map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n');
  fs.writeFileSync(path.join(out, 'README.md'), readme(k));
  return { out, videos: k.advert.length + k.episodes.length, playlists: k.playlists.length };
}

module.exports = { TITLE_MAX, DESCRIPTION_MAX, TAGS_MAX, tube, manualLessons, kit, problems, writeKit };

if(require.main === module){
  const a = process.argv.slice(2);
  const i = a.indexOf('--out');
  const out = i >= 0 ? path.resolve(a[i + 1]) : path.join(ROOT, 'videos', 'course', 'youtube');
  const r = writeKit(out);
  console.log('course-youtube: ' + r.videos + ' videos and ' + r.playlists + ' playlists in ' + path.relative(process.cwd(), r.out));
}
