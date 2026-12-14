// 74. The map of which tests a change reaches (tools/test-impact.js, npm run test:changed):
// every file under src/ and tools/ is known to it, every test file is found to load something,
// the tools read only what the map says they read, and it is conservative — shared code, the
// build, the helpers, a file format, the settings or any file it doesn't know run every test,
// group 0 always runs — while an fmGraph-only change runs fmGraph's groups. Node only.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { test, expect, ROOT } = require('./helpers/apps');
const I = require('../tools/test-impact.js');
const { appSources } = require('../tools/build.js');

const TOOL = path.join(ROOT, 'tools', 'test-impact.js');
const run = (...args) => spawnSync(process.execPath, [TOOL, ...args], { cwd: ROOT, encoding: 'utf8' });
const tracked = (dir) => spawnSync('git', ['ls-files', dir], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
const ALL = I.testFiles();
const pick = (...files) => I.impactOf(files);
// This file names the files its cases change, so the map rightly counts it as loading them;
// the cases that expect only smoke leave it out.
const SELF = 'tests/74-test-impact.spec.js';
const others = (tests) => tests.filter(t => t !== SELF);

test('every file under src/ and tools/ is known to the map, and reaches a test unless it is a tool no test runs', () => {
  const files = [...tracked('src'), ...tracked('tools')];
  expect(files.length).toBeGreaterThan(130);
  for(const f of files){
    const r = I.reachOf(f);
    expect(r.full || '', f).not.toMatch(/doesn't know/);
    if(r.full) continue;
    // Group 74 counts only for the tool it tests (it names other files in its cases).
    const tests = (f === 'tools/test-impact.js' ? pick(f).tests : others(pick(f).tests)).filter(t => t !== I.SMOKE);
    if(I.NOT_TESTED[f]) expect(tests, f).toEqual([]);
    else expect(tests.length, f + ' reaches no test').toBeGreaterThan(0);
  }
  // Every new folder is caught too: a file the map has never seen runs every test.
  for(const f of ['src/new-app/js/01-start.js', 'src/fmide/new-folder/thing.js', 'tools/new-tool.js', 'new-folder/file.txt', 'tests/new-folder/x.json']){
    expect(pick(f).full, f).toBe(true);
  }
});

test('every test file is found to load something, and every fixture folder is loaded by a test', () => {
  for(const t of ALL){
    const loads = [...I.loadsOf(t)].filter(l => l !== t);
    expect(loads.filter(l => l === I.SITE || /^(apps|src|tools)\//.test(l)).length, t + ' loads nothing the map can see (add it to EXTRA_LOADS)').toBeGreaterThan(0);
  }
  const folders = fs.readdirSync(path.join(ROOT, 'tests', 'fixtures'), { withFileTypes: true }).filter(e => e.isDirectory()).map(e => 'tests/fixtures/' + e.name + '/');
  for(const f of folders) expect(ALL.some(t => I.loadsOf(t).has(f)), f).toBe(true);
});

test('the build\'s own list of each app\'s files: its page, styles, every script piece, includes and modules', () => {
  const apps = appSources();
  expect(apps.map(a => a.app)).toEqual(['fmIDE', 'ExcelExporter', 'fmGraph', 'fmViewer']);
  const dirs = { fmIDE: 'src/fmide', ExcelExporter: 'src/excel-exporter', fmGraph: 'src/fmgraph', fmViewer: 'src/viewer' };
  for(const a of apps){
    const d = dirs[a.app];
    expect(a.files).toContain(d + '/index.html');
    expect(a.files).toContain(d + '/styles.css');
    for(const f of fs.readdirSync(path.join(ROOT, d, 'js'))) expect(a.files).toContain(d + '/js/' + f);
    expect(a.files).toContain('src/shared/escaping.js');
    for(const f of a.files) expect(fs.existsSync(path.join(ROOT, f)), f).toBe(true);
  }
  expect(apps[1].files).toContain('src/excel-exporter/formulas/core-translation.js');
  expect(apps[1].files).toContain('src/excel-exporter/js-head/01-xlsx-writer.js');
  expect(apps[0].files).toContain('src/fmide/modules/expression.js');
  expect(apps[2].files).not.toContain('src/excel-exporter/formulas/core-translation.js');
  expect(apps[3].files.filter(f => f.startsWith('src/excel-exporter/'))).toEqual([]);
});

test('the tools read only what the map says they read', () => {
  const reads = new Set();
  const real = fs.readFileSync;
  fs.readFileSync = function(file, ...rest){
    if(typeof file === 'string' || file instanceof URL) reads.add(path.relative(ROOT, String(file)).split(path.sep).join('/'));
    return real.call(this, file, ...rest);
  };
  const ran = {};
  const record = (tool, fn) => { reads.clear(); fn(); ran[tool] = [...reads]; };
  try{
    record('tools/build-help.js', () => require('../tools/build-help.js').buildHelp());
    record('tools/build-manual.js', () => require('../tools/build-manual.js').buildManual());
    record('tools/build-library.js', () => require('../tools/build-library.js').buildLibrary(path.join(ROOT, 'tests', 'fixtures', 'library', 'sample-library')));
    record('tools/video-scripts.js', () => require('../tools/video-scripts.js').loadTutorials());
    record('tools/test-parts.js', () => require('../tools/test-parts.js').readDurations());
  } finally {
    fs.readFileSync = real;
  }
  for(const [tool, files] of Object.entries(ran)){
    const loads = [...I.toolLoads(tool)];
    const own = files.filter(f => !f.startsWith('..') && !f.startsWith('node_modules/') && !f.startsWith('tests/fixtures/library/'));
    expect(own.length, tool).toBeGreaterThan(0);
    for(const f of own){
      const known = loads.some(l => I.touches(l, f)) || I.FULL_SUITE.some(([p]) => p.endsWith('/') ? f.startsWith(p) : f === p);
      expect(known, tool + ' reads ' + f + ', which TOOL_INPUTS doesn\'t name').toBe(true);
    }
  }
});

test('shared code, the build, the helpers, a file format, the settings and a deleted source file run every test', () => {
  for(const f of ['src/shared/ir.js', 'src/shared/package.json', 'tools/build.js', 'tests/helpers/apps.js', 'tests/helpers/fmide.js',
    'tests/fixtures/formats/sys-current.json', 'src/fmide/js/04-file-formats.js', 'src/excel-exporter/js/04-file-formats.js', 'src/fmgraph/js/06b-board-files.js',
    'playwright.config.js', 'package-lock.json', '.github/workflows/tests.yml', 'library', 'src/fmide/js/99-gone.js']){
    const r = pick(f);
    expect(r.full, f).toBe(true);
    expect(r.tests, f).toEqual(ALL);
  }
  // One such file among small ones is enough.
  expect(pick('docs/step13-zoom.md', 'src/shared/uom.js').full).toBe(true);
});

test('package.json: only test: shortcuts changed runs the files they name; anything else in it runs every test', () => {
  const base = fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8');
  const pkg = JSON.parse(base);
  const changed = (edit) => { const p = JSON.parse(base); edit(p); return JSON.stringify(p, null, 2); };
  const withPackage = (head) => I.impactOf(['package.json'], { packageTexts: { base, head } });
  // A new shortcut: the files it names; a beginning, as Playwright reads it, every file it begins.
  expect(withPackage(changed(p => { p.scripts['test:x'] = 'playwright test tests/73-fmgraph-fixed-scale.spec.js'; })).tests)
    .toEqual([I.SMOKE, 'tests/73-fmgraph-fixed-scale.spec.js']);
  expect(withPackage(changed(p => { p.scripts['test:y'] = 'playwright test tests/6-formats tests/44-zoom.spec.js'; })).tests)
    .toEqual([I.SMOKE, 'tests/6-formats-excelexporter.spec.js', 'tests/6-formats-fmide.spec.js', 'tests/6-formats-showcase.spec.js', 'tests/44-zoom.spec.js']);
  // One changed: every file it now names; one taken out, or the same file: smoke only.
  expect(withPackage(changed(p => { p.scripts['test:pinch'] += ' tests/27-touch.spec.js'; })).tests)
    .toEqual([I.SMOKE, 'tests/27-touch.spec.js', 'tests/45-pinch-zoom.spec.js']);
  expect(withPackage(changed(p => { delete p.scripts['test:pinch']; })).tests).toEqual([I.SMOKE]);
  expect(withPackage(base).tests).toEqual([I.SMOKE]);
  // Everything else runs every test: the scripts that always do, any other script, any other
  // field, a shortcut that isn't just "playwright test" and test files, one naming no test
  // file, a file that isn't JSON.
  expect(I.SCRIPTS_THAT_RUN_EVERYTHING).toEqual(['test', 'test:changed', 'test:update-snapshots']);
  const everything = [
    changed(p => { p.scripts['test:changed'] += ' --why'; }),
    changed(p => { p.scripts['test:update-snapshots'] = 'playwright test tests/8-snapshots.spec.js --update-snapshots'; }),
    changed(p => { p.scripts.test = 'playwright test tests/0-smoke.spec.js'; }),
    changed(p => { p.scripts.build = 'node tools/build.js --quiet'; }),
    changed(p => { p.scripts['bench2'] = 'node tools/bench-calc.js'; }),
    changed(p => { p.devDependencies.jszip = '3.10.1'; }),
    changed(p => { p.name = 'other'; }),
    changed(p => { p.scripts['test:z'] = 'playwright test -g "Tree view"'; }),
    changed(p => { p.scripts['test:z'] = 'playwright test tests/44-zoom.spec.js --update-snapshots'; }),
    changed(p => { p.scripts['test:z'] = 'node tools/serve.js'; }),
    changed(p => { p.scripts['test:z'] = 'playwright test tests/99-nothing'; }),
    changed(p => { p.scripts['test:z'] = ['playwright test tests/44-zoom.spec.js']; }),
    '{ not json',
  ];
  for(const head of everything){
    const r = withPackage(head);
    expect(r.full, head.slice(0, 300)).toBe(true);
    expect(r.tests).toEqual(ALL);
  }
  expect(pkg.scripts['test:pinch']).toBe('playwright test tests/45-pinch-zoom.spec.js');
});

test('an fmGraph-only change runs fmGraph\'s groups, not the Excel or calculation ones', () => {
  const r = pick('src/fmgraph/js/05-render.js');
  expect(r.full).toBe(false);
  expect(r.tests[0]).toBe(I.SMOKE);
  const fmGraphGroups = ALL.filter(t => /fmgraph|-boards/.test(t));
  expect(fmGraphGroups.length).toBeGreaterThan(12);
  for(const t of fmGraphGroups) expect(r.tests, t).toContain(t);
  for(const t of ['1-excel-structure', '2-excel-values', '3-excel-layout', '17-agreement', '18-ir', '19-excel-ir', '27-touch', '44-zoom', '67-excel-sensitivity']){
    expect(r.tests, t).not.toContain('tests/' + t + '.spec.js');
  }
  expect(r.tests.length).toBeLessThanOrEqual(ALL.length / 2); // at most half: made viewers carry fmGraph's board engine (the owner's choice, 29 October 2026)
});

// The showcase viewer (phase V1 of docs/viewer-brief.md): a change to its own pieces runs its group,
// (and the site's, which carries it), not fmGraph's own, ExcelExporter's or the calculation's.
test('a viewer-only change runs the viewer\'s group, not the Excel, fmGraph or calculation ones', () => {
  const r = pick('src/viewer/js/03-view.js');
  expect(r.full).toBe(false);
  expect(r.tests).toContain('tests/91-viewer.spec.js');
  for(const t of ['1-excel-structure', '17-agreement', '18-ir', '68-fmgraph-phone', '82-fmgraph-play', '6-formats-showcase', '7-ui-fmide']){
    expect(r.tests, t).not.toContain('tests/' + t + '.spec.js');
  }
  expect(I.loadsOf('tests/91-viewer.spec.js').has(I.APP_PAGES.fmViewer)).toBe(true);
  expect(r.tests.length).toBeLessThan(ALL.length / 4);
});

// fmIDE carries the viewer packed (phase V3, the build's <!-- build:viewer-page -->): the viewer's
// sources stay the viewer's, so a viewer change runs the group that makes viewers in fmIDE (94)
// besides the viewer's own, and not fmIDE's other groups; the packer is part of the build.
test('a viewer change reaches the group making viewers, not fmIDE\'s others; the packer runs everything', () => {
  const r = pick('src/viewer/js/03-view.js');
  for(const t of ['91-viewer', '93-viewer-board', '94-make-showcase-viewer']) expect(r.tests, t).toContain('tests/' + t + '.spec.js');
  for(const t of ['10-documents', '6-formats-fmide', '31-help']) expect(r.tests, t).not.toContain('tests/' + t + '.spec.js');
  const fmide = appSources().find(a => a.app === 'fmIDE').files;
  expect(fmide.filter(f => f.startsWith('src/viewer/'))).toEqual([]);
  expect(pick('tools/pack.js').full).toBe(true);
});

// fmGraph's board engine (phase V2): the viewer takes its fragments in, so the map has an engine
// fragment in both apps' pages and runs the viewer's groups for it; fmGraph's editing is in
// fmGraph's page alone.
test('a change to fmGraph\'s board engine reaches the viewer\'s page and groups; one to its editing only fmGraph\'s page', () => {
  const pages = (f) => (I.map().appsOf.get(f) || []).slice().sort();
  expect(pages('src/fmgraph/js/05b-chart-render.js')).toEqual(['apps/fmGraph.html', 'apps/fmViewer.html']);
  expect(pages('src/fmgraph/board.css')).toEqual(['apps/fmGraph.html', 'apps/fmViewer.html']);
  expect(pages('src/fmgraph/js/05p-free-grid.js')).toEqual(['apps/fmGraph.html']);
  expect(pages('src/fmgraph/js/05b-chart-render-edit.js')).toEqual(['apps/fmGraph.html']);
  const engine = pick('src/fmgraph/js/05b-chart-render.js');
  for(const t of ['91-viewer', '93-viewer-board', '48-fmgraph-charts', '92-fmgraph-board-engine']) expect(engine.tests, t).toContain('tests/' + t + '.spec.js');
  const edit = pick('src/fmgraph/js/05p-free-grid.js');
  expect(edit.tests).toContain('tests/89-fmgraph-free-grid.spec.js');
  for(const t of ['1-excel-structure', '18-ir']) expect(edit.tests, t).not.toContain('tests/' + t + '.spec.js');
});

test('an app named only in a test\'s comments is not opened by it (27 October 2026)', () => {
  // Group 6 names fmGraph's boards and group 65 fmGraph's fixed scale only in comments: neither
  // opens fmGraph. Group 88 opens it (openApp(page, 'fmGraph')), and mentions it in comments too.
  for(const t of ['tests/6-formats-fmide.spec.js', 'tests/65-modules-in-node.spec.js']){
    const text = fs.readFileSync(path.join(ROOT, t), 'utf8');
    expect(text, t).toMatch(/^\s*\/\/.*fmGraph/m);
    expect(I.loadsOf(t).has(I.APP_PAGES.fmGraph), t).toBe(false);
  }
  expect(I.loadsOf('tests/88-fmgraph-play-gif.spec.js').has(I.APP_PAGES.fmGraph)).toBe(true);
  const r = pick('src/fmgraph/js/05-render.js').tests;
  for(const t of ['6-formats-fmide', '65-modules-in-node']) expect(r, t).not.toContain('tests/' + t + '.spec.js');
  expect(r).toContain('tests/88-fmgraph-play-gif.spec.js');
});

test('an fmIDE-only change runs the groups that can open fmIDE, not those that only name it', () => {
  const r = pick('src/fmide/js/07b-zoom.js');
  expect(r.full).toBe(false);
  // Open fmIDE: through its opener or helper, its page, the site, or another app's Back to fmIDE.
  for(const t of ['7-ui-fmide', '10-documents', '12-web-app', '17-agreement', '27-touch', '33-tutorials', '44-zoom', '47-fmgraph', '59-excel-from-fmide', '68-fmgraph-phone', '70-fmide-phone']){
    expect(r.tests, t).toContain('tests/' + t + '.spec.js');
  }
  // Name fmIDE only (file kinds such as 'fmIDE-excel-style', test titles) and never open it.
  for(const t of ['2-excel-values', '4-format-roles', '36-module-layouts', '46-excel-page', '49-fmgraph-boards', '73-fmgraph-fixed-scale']){
    expect(r.tests, t).not.toContain('tests/' + t + '.spec.js');
  }
  // fmIDE's expression module is loaded on its own in Node by group 65.
  expect(pick('src/fmide/modules/expression.js').tests).toContain('tests/65-modules-in-node.spec.js');
});

test('smaller changes: documentation, a tool, a test file, a fixture, an ExcelExporter module', () => {
  // Documentation no test reads: smoke only.
  for(const f of ['docs/step13-zoom.md', 'README.md', 'CHANGELOG.md', 'CLAUDE.md', 'tests/SPEC.md', '.claude/rules/fmgraph.md']){
    expect(others(pick(f).tests), f).toEqual([I.SMOKE]);
  }
  // The licence the help pages and catalogue carry goes into the site.
  expect(pick('docs/LICENSE-CC-BY-4.0.txt').tests).toEqual(expect.arrayContaining(['tests/25-library-catalogue.spec.js', 'tests/34-help-site.spec.js']));
  expect(others(pick('tools/serve.js').tests)).toEqual([I.SMOKE]);
  expect(others(pick('tools/test-parts.js').tests)).toEqual([I.SMOKE, 'tests/66-test-parts.spec.js']);
  expect(pick('tools/test-impact.js').tests).toEqual([I.SMOKE, SELF]);
  expect(pick('tools/check-library.js').tests).toEqual(expect.arrayContaining(['tests/24-library-checker.spec.js', 'tests/25-library-catalogue.spec.js']));
  // A test file runs itself, and the parts check (a new file must land in a part).
  expect(others(pick('tests/44-zoom.spec.js').tests)).toEqual([I.SMOKE, 'tests/44-zoom.spec.js', 'tests/66-test-parts.spec.js']);
  // A fixture runs the tests that load its folder.
  const agreement = pick('tests/fixtures/agreement/empty-operators.json').tests;
  expect(agreement).toContain('tests/17-agreement.spec.js');
  expect(agreement).not.toContain('tests/44-zoom.spec.js');
  // ExcelExporter's formula module reaches the tests that load it in Node, and ExcelExporter's.
  const formulas = pick('src/excel-exporter/formulas/operator-spellings.js').tests;
  for(const t of ['19-excel-ir', '65-modules-in-node', '1-excel-structure', '17-agreement']) expect(formulas).toContain('tests/' + t + '.spec.js');
  expect(formulas).not.toContain('tests/48-fmgraph-charts.spec.js');
  // fmIDE's command list is read by the help pages' build.
  expect(pick('src/fmide/js/01-setup-commands-keys.js').tests).toContain('tests/34-help-site.spec.js');
});

test('the command prints the test files, one per line, and why with --why', () => {
  const r = run('--files', 'src/fmgraph/js/05-render.js');
  expect(r.status).toBe(0);
  const printed = r.stdout.trim().split('\n');
  expect(printed).toEqual(pick('src/fmgraph/js/05-render.js').tests);
  // Playwright reads each as a pattern: no file's path may hold another's.
  for(const p of ALL) expect(ALL.filter(q => q.includes(p)), p).toEqual([p]);
  const why = run('--why', '--files', 'src/fmgraph/js/05-render.js', 'docs/step13-zoom.md');
  expect(why.status).toBe(0);
  expect(why.stdout).toContain('src/fmgraph/js/05-render.js — part of fmGraph');
  expect(why.stdout).toContain('docs/step13-zoom.md — documentation');
  expect(why.stdout).toMatch(/tests\/0-smoke\.spec\.js {2}← \(always\)/);
  const full = run('--files', 'src/shared/ir.js');
  expect(full.stdout.trim().split('\n')).toEqual(ALL);
});

// Tests that name an app only for its help data (HELP_DATA_ONLY, the owner's choice of
// 14 December 2026): group 103 reads fmGraph's help and video links as data, so an fmGraph
// change doesn't run it, but a change to that data does; the entry counts for nothing once
// the test's code can open fmGraph.
test('a test naming fmGraph only for its help data is not run for fmGraph\'s code, but is for its help data', () => {
  for(const [spec, e] of Object.entries(I.HELP_DATA_ONLY)){
    expect(fs.existsSync(path.join(__dirname, '..', spec)), spec).toBe(true);
    expect(e.app).toBe('fmGraph');
    expect(typeof e.why === 'string' && e.why.length > 10, spec).toBe(true);
    expect(I.loadsOf(spec).has(I.APP_PAGES.fmGraph), spec).toBe(false);
  }
  const g = 'tests/103-video-links.spec.js';
  expect(pick('src/fmgraph/js/05-render.js').tests).not.toContain(g);
  for(const f of ['src/help/fmgraph-help.js', 'src/help/fmgraph-tutorials.js', 'src/help/videos.js', 'src/shared/help-panel.js']) expect(pick(f).tests, f).toContain(g);
  for(const code of ["await openApp(page, 'fmGraph');", "read('apps', 'fmGraph.html')", 'await openFmGraph(page);', 'window.fmGraph.addBar()']) expect(I.OPENS_FMGRAPH.test(code), code).toBe(true);
  expect(I.OPENS_FMGRAPH.test("V.VIDEO_LINKS.fmgraph['bars']; read('src', 'help', 'fmgraph-help.js')")).toBe(false);
});
