#!/usr/bin/env node
// The video links in Help (build step 10, phase H4c; docs/step10-help.md): writes the course's
// episodes (tools/course.js) and each public episode's YouTube id into the help's video tables —
// src/help/videos.js (COURSE_VIDEOS, every episode; CC BY 4.0) and ExcelExporter's own
// src/excel-exporter/help/excel-videos.js (EXCEL_COURSE_VIDEOS, section F; its licence) —
// between their "video table: begin" and "video table: end" lines. Which topics and
// tutorials link which episodes is written by hand below those lines and is never touched here.
//
//   node tools/video-links.js LOG     LOG: the upload log, JSON { videos: { A01: { videoId,
//                                     public }, … } }. Only episodes marked public get an id;
//                                     the others keep '' and their links stay hidden.
//   node tools/video-links.js --check  only checks the tables match the course (titles, order)
//
// The log's path is given each time and never written anywhere. Node only, no packages, no network.
'use strict';

const fs = require('fs');
const path = require('path');
const { episodes } = require('./course.js');

const ROOT = path.join(__dirname, '..');
const TABLES = [
  { file: path.join(ROOT, 'src', 'help', 'videos.js'), sections: null },
  { file: path.join(ROOT, 'src', 'excel-exporter', 'help', 'excel-videos.js'), sections: ['F'] },
];
const BEGIN = '// video table: begin', END = '// video table: end';
const ID = /^[A-Za-z0-9_-]{11}$/;

const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

// The ids a table holds now (so --check and a log without an episode keep them).
function currentIds(text){
  const ids = {};
  for(const m of text.matchAll(/^\s*([A-H]\d\d): \{ title: '(?:[^'\\]|\\.)*', id: '([A-Za-z0-9_-]*)' \}/gm)) ids[m[1]] = m[2];
  return ids;
}

function tableLines(list, ids){
  return list.map(e => '  ' + e.id + ': { title: ' + q(e.title) + ', id: ' + q(ids[e.id] || '') + ' },');
}

function writeTables(log, check){
  const all = episodes();
  let changed = 0;
  for(const t of TABLES){
    const text = fs.readFileSync(t.file, 'utf8');
    const a = text.indexOf(BEGIN), b = text.indexOf(END);
    if(a < 0 || b < a) throw new Error(path.relative(ROOT, t.file) + ': its "' + BEGIN + '" and "' + END + '" lines were not found.');
    const ids = currentIds(text.slice(a, b));
    const list = all.filter(e => !t.sections || t.sections.includes(e.section));
    if(log){
      list.forEach(e => {
        const v = log.videos && log.videos[e.id];
        const id = v && v.public === true && typeof v.videoId === 'string' && ID.test(v.videoId) ? v.videoId : '';
        if(id) ids[e.id] = id;
        else delete ids[e.id]; // no longer public: hidden again
      });
    }
    const block = BEGIN + '\n' + tableLines(list, ids).join('\n') + '\n';
    const next = text.slice(0, a) + block + text.slice(b);
    if(next !== text){
      changed++;
      if(check) throw new Error(path.relative(ROOT, t.file) + ' does not match the course (tools/course.js): run node tools/video-links.js LOG.');
      fs.writeFileSync(t.file, next);
    }
    const shown = list.filter(e => ids[e.id]).length;
    console.log(path.relative(ROOT, t.file) + ': ' + shown + ' of ' + list.length + ' episodes have a public video.');
  }
  return changed;
}

if(require.main === module){
  const arg = process.argv[2];
  try{
    if(arg === '--check'){ writeTables(null, true); process.exit(0); }
    if(!arg){ console.error('Usage: node tools/video-links.js LOG  (the upload log, JSON)  |  --check'); process.exit(2); }
    const log = JSON.parse(fs.readFileSync(arg, 'utf8'));
    const n = writeTables(log, false);
    console.log(n ? 'Written. Run npm run build next.' : 'Nothing changed.');
  }catch(e){ console.error(e.message); process.exit(1); }
}

module.exports = { writeTables, currentIds, BEGIN, END };
