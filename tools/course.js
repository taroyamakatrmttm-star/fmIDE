#!/usr/bin/env node
// The video course (docs/course-brief.md): short films, in the order a person learns fmIDE,
// ExcelExporter, fmGraph and fmShowcase, each made like the advert (tools/ad-storyboard.js) —
// a hook, the episode's title, the real apps at a good pace with big captions, what it showed,
// and the next episode. The episodes are in tools/course/, one file per section; this file
// puts them in order, wraps each in its cards and works out its times. tools/record-course.js
// films them; test group 102 checks them in Node.
//
// Every episode is made of the same five parts, so episodes can be joined into longer films
// later (record-course.js --join): its hook, its title, its scenes, what it showed, the next.
// A joined film keeps the first hook, every title, scenes and "what it showed", and the last
// "next"; its chapters are the titles.
//
//   node tools/course.js           prints the course: every episode, its length and its lessons
//
// Node only, no packages, no network.
'use strict';

const SECTIONS = [
  { id: 'A', name: 'Start here', app: 'fmIDE', file: './course/a-start.js' },
  { id: 'B', name: 'Every operator', app: 'fmIDE', file: './course/b-operators.js' },
  { id: 'C', name: 'Building bigger', app: 'fmIDE', file: './course/c-building.js' },
  { id: 'D', name: 'Reusing your work', app: 'fmIDE', file: './course/d-reuse.js' },
  { id: 'E', name: 'Macros and scripting', app: 'fmIDE', file: './course/e-macros.js' },
  { id: 'F', name: 'ExcelExporter', app: 'ExcelExporter', file: './course/f-excel.js' },
  { id: 'G', name: 'fmGraph', app: 'fmGraph', file: './course/g-fmgraph.js' },
  { id: 'H', name: 'fmShowcase', app: 'fmShowcase', file: './course/h-showcase.js' },
];

// The cards' lengths (seconds), the same in every episode.
const CARD_SECONDS = { hook: 3.5, title: 2.5, points: 4.5, next: 3 };
const MIN_SECONDS = 60, MAX_SECONDS = 180;
const CAPTION_MAX = 52;
const SERIES = 'fmIDE';

function loadSections(){
  return SECTIONS.map(s => Object.assign({}, s, { episodes: require(s.file).EPISODES }));
}
// Every episode in order, each with its section and the one after it.
function episodes(){
  const all = [];
  loadSections().forEach(s => s.episodes.forEach(e => all.push(Object.assign({ section: s.id, sectionName: s.name }, e))));
  all.forEach((e, i) => { e.index = i; e.next = all[i + 1] || null; });
  return all;
}

// An episode's parts in order: { id, role, seconds, card? | scene? }. A scene may be a card of
// its own (`card` in place of `act`): a point the apps can't show, made big.
function partsOf(e){
  const card = (role, c) => ({ id: e.id + '-' + role, role, seconds: CARD_SECONDS[role], card: Object.assign({ section: e.section }, c) });
  return [
    card('hook', { kind: 'statement', lines: e.hook.lines, bits: e.hook.bits || [] }),
    card('title', { kind: 'title', series: SERIES, code: e.id, title: e.title, part: e.sectionName }),
  ].concat(e.scenes.map(s => s.card
    ? { id: e.id + '-' + s.id, role: 'scene', seconds: s.seconds, card: Object.assign({ section: e.section }, s.card) }
    : { id: e.id + '-' + s.id, role: 'scene', seconds: s.seconds, scene: s }), [
    card('points', { kind: 'points', title: 'You just saw', lines: e.learned }),
    card('next', e.next ? { kind: 'next', title: e.next.title } : { kind: 'next', label: 'That’s the series', title: 'Now build yours' }),
  ]);
}
const secondsOf = (e) => partsOf(e).reduce((a, p) => a + p.seconds, 0);

// The parts a joined film keeps, from several episodes in order.
function joinedParts(list){
  const out = [];
  list.forEach((e, i) => partsOf(e).forEach(p => {
    if(p.role === 'hook' && i > 0) return;
    if(p.role === 'next' && i < list.length - 1) return;
    out.push(Object.assign({ episode: e }, p));
  }));
  return out;
}

// "A01-A05", "A03", "A" (a whole section) or "all" → the episodes, in order.
function select(args){
  const all = episodes();
  if(!args.length || args.includes('all')) return all;
  const pick = new Set();
  for(const a of args){
    const range = /^([A-Z]\d\d)-([A-Z]\d\d)$/.exec(a);
    if(range){
      const i = all.findIndex(e => e.id === range[1]), j = all.findIndex(e => e.id === range[2]);
      if(i < 0 || j < 0 || j < i) throw new Error('course: no episodes ' + a);
      all.slice(i, j + 1).forEach(e => pick.add(e.id));
    } else if(/^[A-Z]$/.test(a)){
      const some = all.filter(e => e.section === a);
      if(!some.length) throw new Error('course: no section ' + a);
      some.forEach(e => pick.add(e.id));
    } else {
      if(!all.some(e => e.id === a)) throw new Error('course: no episode ' + a);
      pick.add(a);
    }
  }
  return all.filter(e => pick.has(e.id));
}

// The words of a card, as they are read.
function cardWords(c){
  if(c.kind === 'title') return [c.code, c.title];
  if(c.kind === 'sheet') return [c.title];
  if(c.kind === 'code') return [c.title];
  if(c.kind === 'points') return [c.title].concat(c.lines);
  if(c.kind === 'next') return [(c.label || 'Next') + ':', c.title];
  return c.lines.slice();
}

const sec = (s) => (Math.round(s * 10) / 10).toFixed(1).replace(/\.0$/, '');
const clock = (s) => { const r = Math.round(s); return Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0'); };

// The course as Markdown: every episode, its length and the manual lessons it shows.
function courseMarkdown(list = episodes()){
  let section = null;
  const rows = [];
  for(const e of list){
    if(e.section !== section){ section = e.section; rows.push('', '## ' + e.section + ' — ' + e.sectionName, '', '| Episode | Title | Length | Lessons |', '|---|---|---|---|'); }
    rows.push('| ' + e.id + ' | ' + e.title + ' | ' + clock(secondsOf(e)) + ' | ' + e.lessons.join(', ') + ' |');
  }
  const total = list.reduce((a, e) => a + secondsOf(e), 0);
  return '# The fmIDE video course\n\n' + list.length + ' episodes, ' + clock(total) + ' in all. Words on screen, no voice.\n' + rows.join('\n') + '\n';
}

// One episode's script: each part with its time and words (for a voice-over, or to read).
function episodeScript(e, said){
  let t = 0;
  const lines = ['# ' + e.id + ' — ' + e.title, '', 'Lessons: ' + e.lessons.join(', ') + ' · ' + clock(secondsOf(e)), ''];
  for(const p of partsOf(e)){
    const words = p.card ? cardWords(p.card).join(' ') : (said && said[p.id] ? said[p.id].map(w => w.text) : p.scene.captions.map(c => c.text)).join(' / ');
    lines.push('- **' + sec(t) + ' s** ' + (p.card ? '(' + p.role + ') ' : '') + words);
    t += p.seconds;
  }
  return lines.join('\n') + '\n';
}

module.exports = { SECTIONS, CARD_SECONDS, MIN_SECONDS, MAX_SECONDS, CAPTION_MAX, SERIES, episodes, partsOf, secondsOf, joinedParts, select, cardWords, courseMarkdown, episodeScript, clock };
if(require.main === module) process.stdout.write(courseMarkdown());
