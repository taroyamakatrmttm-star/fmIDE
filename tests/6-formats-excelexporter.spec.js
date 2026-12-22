// 6. File formats — ExcelExporter: models and mapping files.
const fs = require('fs');
const { test, expect, fixture, readFixture } = require('./helpers/apps');
const X = require('./helpers/excel');
const S = require('./helpers/storage');

const file = (name) => fixture('formats', name + '.json');
const loadStatus = (page) => page.locator('#loadStatus .status');
const genStatus = (page) => page.locator('#genStatus .status');

async function tabNames(page){
  return page.locator('#tabsBody input[type=text]').evaluateAll(els => els.map(e => e.value));
}
async function renameFirstTab(page, name){
  const input = page.locator('#tabsBody input[type=text]').first();
  await input.fill(name);
  await input.dispatchEvent('change');
}
async function importMapping(page, path){
  await page.setInputFiles('#mappingFileInput', path);
}
// Saved layouts in browser storage never carry the file envelope.
async function expectCleanStorage(page){
  await expect.poll(() => S.storedKeys(page, 'ExcelExporter', 'fmide-excelmap-')).not.toHaveLength(0);
  const saved = Object.values(await S.storedEntries(page, 'ExcelExporter', 'fmide-excelmap-')).map(t => JSON.parse(t));
  for(const m of saved){
    expect(m).not.toHaveProperty('kind');
    expect(m).not.toHaveProperty('version');
  }
  return saved.length;
}

test.beforeEach(async ({ page }) => { await X.openExporter(page); });

for(const name of ['sys-current', 'sys-legacy']){
  test(`${name} loads`, async ({ page }) => {
    await X.loadModelFile(page, file(name));
    await expect(loadStatus(page)).toHaveClass(/ok/);
    await expect(loadStatus(page)).toContainText('1 canvas');
  });
}

// A newer system is v10 since system v9 (phase E2b, the operator choose)
// became current: sys-newer-v5 to -v9 are now ordinary files.
test('sys-newer-v10 asks: Cancel → "Not loaded.", Open Anyway → loads', async ({ page }) => {
  await page.setInputFiles('#fileInput', file('sys-newer-v10'));
  await expect(page.locator('#confirmModal')).toBeVisible();
  await expect(page.locator('#confirmMessage')).toContainText('format version 10');
  await page.click('#confirmCancel');
  await expect(page.locator('#confirmModal')).toBeHidden();
  await expect(loadStatus(page)).toHaveText('Not loaded.');
  await expect(page.locator('#afterLoad')).toBeHidden();

  await page.setInputFiles('#fileInput', file('sys-newer-v10'));
  await expect(page.locator('#confirmModal')).toBeVisible();
  await expect(page.locator('#confirmOk')).toHaveText('Open Anyway');
  await page.click('#confirmOk');
  await expect(loadStatus(page)).toHaveClass(/ok/);
  await expect(page.locator('#afterLoad')).toBeVisible();
});

test('sys-newer-v5 to -v9, the workspaces with a v5 to v9 system inside, and the v6 files with Excel settings are now current files: no question', async ({ page }) => {
  for(const name of ['sys-newer-v5', 'sys-newer-v6', 'sys-newer-v7', 'sys-newer-v8', 'sys-newer-v9', 'ws-nested-newer', 'ws-nested-newer-v6', 'ws-nested-newer-v7', 'ws-nested-newer-v8', 'ws-nested-newer-v9', 'ws-v3', 'ws-v4',
    'sys-v6-excel-settings', 'ws-v6-excel-settings']){
    await page.setInputFiles('#fileInput', file(name));
    await expect(loadStatus(page)).toHaveClass(/ok/);
    await expect(page.locator('#confirmModal')).toBeHidden();
  }
});

test('ws-nested-newer-v10: the confirm mentions its system', async ({ page }) => {
  await page.setInputFiles('#fileInput', file('ws-nested-newer-v10'));
  await expect(page.locator('#confirmModal')).toBeVisible();
  await expect(page.locator('#confirmMessage')).toContainText('its system');
  await page.click('#confirmOk');
  await expect(loadStatus(page)).toHaveClass(/ok/);
});

const NOT_A_MODEL = [
  ['module', /module.*Save System or Export Workspace/],
  ['templates', /templates file.*import it in fmIDE/],
  ['mapping', /mapping file.*Import Mapping JSON/],
  ['preferences', /preferences file.*File → Import Preferences/],
  ['functions', /functions file.*import it in fmIDE/],
  ['excel-style', /Excel style file.*Import Excel Style/],
  ['module-layouts', /module layouts file.*Import Module Layouts/],
];
for(const [name, message] of NOT_A_MODEL){
  test(`${name} loaded as a model says what it is and where it belongs`, async ({ page }) => {
    await X.loadModelFile(page, file(name));
    await expect(loadStatus(page)).toHaveClass(/err/);
    await expect(loadStatus(page)).toHaveText(message);
    await expect(page.locator('#afterLoad')).toBeHidden();
  });
}

test.describe('mapping files', () => {
  test.beforeEach(async ({ page }) => {
    await X.loadModelFile(page, file('sys-current'));
    await expect(loadStatus(page)).toHaveClass(/ok/);
  });

  test('export has kind and version, and re-importing it works', async ({ page }, testInfo) => {
    await renameFirstTab(page, 'Exported Tab');
    const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(exported.kind).toBe('fmIDE-excel-mapping');
    expect(exported.version).toBe(13); // v12: readable workbooks; v13: cfg.periodHeaders; v2: a row may carry its own format and indent; v3: cfg.sensitivity; v4: cfg.graph; v5: cfg.sensitivities; v6: origin and show; v7: cfg.graph.sliders; v8: cfg.graph.charts; v9: a lines chart; v10: a row's style.excelFormat; v11: a Free chart
    expect(exported.cfg.sensitivities).toEqual([{ name: 'Sensitivity', enabled: false, outputs: [], period: 0, steps: 5, charts: 'tabs', variables: [] }]);
    // The first analysis, also as version 4's one cfg.sensitivity, for an older ExcelExporter.
    expect(exported.cfg.sensitivity).toEqual({ enabled: false, outputs: [], period: 0, steps: 5, charts: 'tabs', variables: [] });
    expect(exported.cfg.graph).toEqual({ from: [], board: '', scenarios: [], sliders: [], charts: [] }); // sliders: version 7 (step 19 B4); charts: version 8 (B5)
    expect(exported.tabs.map(t => t.name)).toContain('Exported Tab');
    await renameFirstTab(page, 'Changed Since');
    const saved = testInfo.outputPath('exported-mapping.json');
    fs.writeFileSync(saved, JSON.stringify(exported));
    await importMapping(page, saved);
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    expect(await tabNames(page)).toContain('Exported Tab');
    expect(await expectCleanStorage(page)).toBeGreaterThan(0);
  });

  // map-v2: a version 2 file (before the Tornado and Spider) reads as it is, Sensitivity off;
  // map-v3: a version 3 file (before fmGraph's scenarios) reads as it is, with none.
  for(const name of ['map-export', 'map-legacy', 'map-v2', 'map-v3']){
    test(`${name} imports`, async ({ page }) => {
      await renameFirstTab(page, 'Before Import');
      await importMapping(page, file(name));
      await expect(genStatus(page)).toHaveText('Mapping imported.');
      expect(await tabNames(page)).toEqual(['Revenue Model']);
      expect(await expectCleanStorage(page)).toBeGreaterThan(0);
      await expect(page.locator('#cfgSensEnabled')).not.toBeChecked();
      const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
      const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
      expect(exported.version).toBe(13);
      expect(exported.cfg.graph).toEqual({ from: [], board: '', scenarios: [], sliders: [], charts: [] }); // sliders: version 7 (step 19 B4); charts: version 8 (B5)
      expect(exported.cfg.sensitivities).toEqual([{ name: 'Sensitivity', enabled: false, outputs: [], period: 0, steps: 5, charts: 'tabs', variables: [] }]);
    });
  }

  // map-v4: a version 4 file's one cfg.sensitivity opens as the first analysis, "Sensitivity",
  // and is written again as version 6 — the list, and the copy for an older ExcelExporter.
  test('map-v4 opens as one analysis and is written as version 6', async ({ page }) => {
    await importMapping(page, file('map-v4'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    await expect(page.locator('#sensAnalyses .sens-pick')).toHaveText(['Sensitivity']);
    await expect(page.locator('#cfgSensName')).toHaveValue('Sensitivity');
    await expect(page.locator('#cfgSensEnabled')).toBeChecked();
    await expect(page.locator('#cfgSensSteps')).toHaveValue('3');
    await expect(page.locator('#cfgSensCharts')).toHaveValue('sheet');
    await expect(page.locator('#sensOutputs .sens-name')).toHaveText(['1. Revenue — Revenue Model']);
    const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(exported.version).toBe(13);
    const one = { enabled: true, outputs: ['c1|n22'], period: 0, steps: 3, charts: 'sheet', variables: [] };
    expect(exported.cfg.sensitivities).toEqual([Object.assign({ name: 'Sensitivity' }, one)]);
    expect(exported.cfg.sensitivity).toEqual(one);
    expect(await expectCleanStorage(page)).toBeGreaterThan(0);
  });

  // map-v5: a version 5 file (before an analysis's origin and an input's show, step 19 B3b)
  // reads as it is: its analyses unmarked, every input shown.
  test('map-v5 imports as it is', async ({ page }) => {
    await importMapping(page, file('map-v5'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    await expect(page.locator('#sensAnalyses .sens-pick')).toHaveText(['Sensitivity']);
    await expect(page.locator('#sensAnalyses .sens-state')).toHaveText(['']);
    await expect(page.locator('#cfgSensSteps')).toHaveValue('3');
    const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(exported.version).toBe(13);
    expect(exported.cfg.sensitivities).toEqual([{ name: 'Sensitivity', enabled: true, outputs: ['c1|n22'], period: 0, steps: 3, charts: 'sheet', variables: [] }]);
  });

  // map-v6: a version 6 file (before the Dashboard's sliders, step 19 B4) reads as it is: an
  // analysis made from fmGraph stays marked, its hidden input hidden, and no sliders.
  test('map-v6 imports as it is', async ({ page }) => {
    await importMapping(page, file('map-v6'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    await expect(page.locator('#sensAnalyses .sens-pick')).toHaveText(['What moves Revenue']);
    await expect(page.locator('#sensAnalyses .sens-state')).toHaveText(['fmGraph']);
    const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(exported.version).toBe(13);
    expect(exported.cfg.sensitivities[0].origin).toBe('fmGraph');
    expect(exported.cfg.sensitivities[0].variables).toEqual([{ row: 'c1|n19', by: 'percent', low: -10, high: 10, show: false }]);
    expect(exported.cfg.graph.sliders).toEqual([]);
  });

  // map-v7: a version 7 file (before the Dashboard's charts, step 19 B5) reads as it is: its
  // sliders kept, and no charts.
  test('map-v7 imports as it is', async ({ page }) => {
    await importMapping(page, file('map-v7'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(exported.version).toBe(13);
    expect(exported.cfg.graph.sliders).toEqual([{ row: 'c1|n19', name: 'Unit Price', mode: 'set', periods: { mode: 'all' }, min: 5, max: 15, step: 0.5 }]);
    expect(exported.cfg.graph.charts).toEqual([]);
  });

  // map-v8: a version 8 file (before a Dashboard chart could be a lines chart) reads as it is: its
  // columns chart kept as it was.
  test('map-v8 imports as it is', async ({ page }) => {
    await importMapping(page, file('map-v8'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(exported.version).toBe(13);
    expect(exported.cfg.graph.charts).toEqual([{ kind: 'columns', title: 'Revenue and cash', wide: true, scale: null, periods: { mode: 'all' }, groups: [''],
      parts: [{ row: 'c1|n22', name: 'Revenue', colour: '#2563eb', group: 0 }, { row: 'c1|n27', name: 'Cash', group: 0 }] }]);
  });

  // map-v9: a version 9 file (before a row's own Excel number format code) reads as it is: its
  // lines chart and its row's own number format kept, no code.
  test('map-v9 imports as it is', async ({ page }) => {
    await importMapping(page, file('map-v9'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(exported.version).toBe(13);
    expect(exported.cfg.graph.charts.map(c => c.kind)).toEqual(['columns', 'lines']);
    const revenue = exported.rows.find(r => r.id === 'c1|n22');
    expect(revenue.style.numberFormat).toEqual({ kind: 'number', decimals: 1 });
    expect(revenue.style).not.toHaveProperty('excelFormat');
  });

  // Version 10: a row's own Excel number format code (style.excelFormat) is kept through a
  // mapping file and written as each period cell's format; a code that can't be used is dropped.
  test('a row\'s excelFormat: kept, written exactly, a hostile code dropped', async ({ page }, testInfo) => {
    const map = JSON.parse(fs.readFileSync(file('map-v9'), 'utf8'));
    map.version = 10;
    const code = '#,##0.0;(#,##0.0);"–"';
    const fmt = (excelFormat) => ({ fill: null, font: { color: '#1e293b', weight: 'normal' }, border: { style: 'none' }, numberFormat: { kind: 'percent', decimals: 2 }, excelFormat });
    map.rows.find(r => r.id === 'c1|n22').style = fmt(code);
    map.rows.find(r => r.id === 'c1|n19').style = fmt('0;0;0;0;0;0'); // six sections: refused
    map.rows.find(r => r.id === 'c1|n20').style = fmt('0\u0001"x"'); // a control character: refused
    map.rows.find(r => r.id === 'c1|n27').style = fmt('0'.repeat(101)); // too long: refused
    const saved = testInfo.outputPath('map-v10-codes.json');
    fs.writeFileSync(saved, JSON.stringify(map));
    await importMapping(page, saved);
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(exported.version).toBe(13);
    const style = (id) => exported.rows.find(r => r.id === id).style;
    expect(style('c1|n22').excelFormat).toBe(code);
    ['c1|n19', 'c1|n20', 'c1|n27'].forEach(id => {
      expect(style(id), id).not.toHaveProperty('excelFormat');
      expect(style(id).numberFormat, id).toEqual({ kind: 'percent', decimals: 2 }); // the rest of the row's format kept
    });
    const { wb, bytes } = await X.generate(page);
    const ws = wb.Sheets['Revenue Model'];
    const row = (label) => X.findRow(ws, label)[0];
    const col = X.numToCol(X.periodOneCol(ws));
    expect(ws[col + row('Revenue')].z).toBe(code); // the code wins over the row's percent
    expect(ws[col + row('Unit Price')].z).toBe('0.00%');
    const book = await X.readBack(bytes);
    expect(book.getWorksheet('Revenue Model').getCell(col + row('Revenue')).numFmt).toBe(code);
  });

  // map-v10: a version 10 file (before a Dashboard chart could be fmGraph's Free chart) reads as
  // it is: its charts and its row's own Excel number format code kept.
  test('map-v10 imports as it is', async ({ page }) => {
    await importMapping(page, file('map-v10'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(exported.version).toBe(13);
    expect(exported.cfg.graph.charts.map(c => c.kind)).toEqual(['columns', 'lines']);
    expect(exported.rows.find(r => r.id === 'c1|n22').style.excelFormat).toBe('#,##0.0;(#,##0.0);"–"');
  });

  test('map-newer-v11, now the current version, imports without asking', async ({ page }) => {
    await importMapping(page, file('map-newer-v11'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    await expect(page.locator('#confirmModal')).toBeHidden();
  });

  test('map-newer-v12, now the current version, imports without asking', async ({ page }) => {
    await importMapping(page, file('map-newer-v12'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    await expect(page.locator('#confirmModal')).toBeHidden();
  });

  // map-v11: a version 11 file (before readable workbooks, 13 December 2026) reads as it is: its
  // row format still replaces the role's look (no `layer`), frozen panes come on, brackets stay off.
  test('map-v11 imports as it is', async ({ page }) => {
    await importMapping(page, file('map-v11'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(exported.version).toBe(13);
    expect(exported.cfg).toMatchObject({ freezePanes: true, negativesInBrackets: false });
    expect(exported.rows.find(r => r.id === 'c1|n19').style).toEqual({ fill: null, font: { color: '#1e293b', weight: '700' }, border: { style: 'none' } });
  });

  test('map-newer-v13, now the current version, imports without asking', async ({ page }) => {
    await importMapping(page, file('map-newer-v13'));
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    await expect(page.locator('#confirmModal')).toBeHidden();
  });

  // map-v12: a version 12 file (before the column headings choice, 22 December 2026). Still on the
  // untouched start label (2027, Annual), it takes the model's period names ("Switch all", the
  // owner's choice); map-v12-own-start, whose start label was changed, keeps counting.
  test('map-v12 on the untouched start label takes the model\'s period names; one with its own start label keeps counting', async ({ page }) => {
    for(const [name, want] of [['map-v12', 'model'], ['map-v12-own-start', 'count']]){
      await importMapping(page, file(name));
      await expect(genStatus(page)).toHaveText('Mapping imported.');
      const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
      const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
      expect(exported.version, name).toBe(13);
      expect(exported.cfg.periodHeaders, name).toBe(want);
      expect(exported.cfg.startLabel, name).toBe(name === 'map-v12' ? '2027' : 'FY2030');
    }
  });

  // map-newer-v14: version 13 is now current (map-newer-v13 is no longer newer, since the column
  // headings choice, 22 December 2026; changed on purpose).
  test('map-newer-v14 asks first', async ({ page }) => {
    await renameFirstTab(page, 'Before Import');
    await importMapping(page, file('map-newer-v14'));
    await expect(page.locator('#confirmModal')).toBeVisible();
    await expect(page.locator('#confirmMessage')).toContainText('format version 14');
    await page.click('#confirmCancel');
    await expect(genStatus(page)).toHaveText('Mapping not imported.');
    expect(await tabNames(page)).toEqual(['Before Import']);

    await importMapping(page, file('map-newer-v14'));
    await page.click('#confirmOk');
    await expect(genStatus(page)).toHaveText('Mapping imported.');
    expect(await tabNames(page)).toEqual(['Revenue Model']);
    await expectCleanStorage(page);
  });

  test('a system file imported as a mapping is rejected', async ({ page }) => {
    await renameFirstTab(page, 'Before Import');
    await importMapping(page, file('sys-current'));
    await expect(genStatus(page)).toHaveClass(/err/);
    await expect(genStatus(page)).toContainText('not an ExcelExporter mapping file');
    expect(await tabNames(page)).toEqual(['Before Import']);
    await expectCleanStorage(page);
  });
});

test('a .fmide document (a workspace) loads', async ({ page }, testInfo) => {
  expect(await page.locator('#fileInput').getAttribute('accept')).toContain('.fmide');
  const doc = testInfo.outputPath('Revenue.fmide');
  fs.writeFileSync(doc, fs.readFileSync(fixture('models', 'roles-workspace-edited.json'), 'utf8'));
  await X.loadModelFile(page, doc);
  await expect(loadStatus(page)).toHaveClass(/ok/);
  await expect(loadStatus(page)).toContainText('Loaded Revenue.fmide');
});

test('a version 2 workspace (templates with families and versions) loads', async ({ page }, testInfo) => {
  const ws = JSON.parse(fs.readFileSync(fixture('models', 'roles-workspace-edited.json'), 'utf8'));
  ws.version = 2;
  ws.templates = [{ name: 'Revenue plan', kind: 'module', family: '3f2a9c1e-0000-4000-8000-000000000001', version: 2,
    note: 'price up', versionId: '3f2a9c1e-0000-4000-8000-000000000002', data: { version: 2, kind: 'module', nodes: [], edges: [] } }];
  const doc = testInfo.outputPath('v2.fmide');
  fs.writeFileSync(doc, JSON.stringify(ws));
  await X.loadModelFile(page, doc);
  await expect(loadStatus(page)).toHaveClass(/ok/);
  await expect(loadStatus(page)).toContainText('Loaded v2.fmide');
});

test('a version 3 workspace (with a recipe template) loads', async ({ page }, testInfo) => {
  const ws = JSON.parse(fs.readFileSync(fixture('models', 'roles-workspace-edited.json'), 'utf8'));
  ws.version = 3;
  ws.templates = [{ name: 'Three Statements', kind: 'recipe', family: '3f2a9c1e-0000-4000-8000-000000000011', version: 1, note: '',
    versionId: '3f2a9c1e-0000-4000-8000-000000000012', data: { kind: 'recipe', parts: [{ family: '3f2a9c1e-0000-4000-8000-000000000001', version: 'latest', name: 'Income Statement' }] } }];
  const doc = testInfo.outputPath('v3.fmide');
  fs.writeFileSync(doc, JSON.stringify(ws));
  await X.loadModelFile(page, doc);
  await expect(loadStatus(page)).toHaveClass(/ok/);
  await expect(loadStatus(page)).toContainText('Loaded v3.fmide');
});

// Workspace v6 (step 8, phase 8b): templates and library functions may say which library pack
// they came from (`origin`). ExcelExporter ignores both, so a v5 and a v6 workspace open the
// same, and write the same workbook; a v7 one asks first.
test.describe('workspace v6 (origins)', () => {
  const withOrigins = () => {
    const ws = JSON.parse(fs.readFileSync(file('ws-v5'), 'utf8'));
    ws.version = 6;
    const origin = { packId: 'pack-sample-0001', packTitle: '<b>Sample</b> pack', author: '<img src=x onerror="window.__pwned=1">', licence: 'CC-BY-4.0' };
    ws.templates.forEach(t => { t.origin = origin; });
    ws.functions.forEach(d => { d.origin = origin; });
    return ws;
  };
  test('ws-v5 and a v6 workspace with origins load without a question and give the same workbook', async ({ page, pageErrors }, testInfo) => {
    const sheets = [];
    for(const p of [file('ws-v5'), (() => { const q = testInfo.outputPath('ws-v6-origins.json'); fs.writeFileSync(q, JSON.stringify(withOrigins())); return q; })()]){
      await page.setInputFiles('#fileInput', p);
      await expect(loadStatus(page)).toHaveClass(/ok/);
      await expect(page.locator('#confirmModal')).toBeHidden();
      const { wb } = await X.generate(page);
      sheets.push(JSON.stringify(wb));
    }
    expect(sheets[1]).toBe(sheets[0]);
    expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
    expect(pageErrors).toEqual([]);
  });
  // Workspace v17 is current since a system template may carry a whole Excel layout: a newer
  // one is v18 (changed on purpose, 13 December 2026).
  test('a v18 workspace asks first', async ({ page }, testInfo) => {
    const ws = withOrigins();
    ws.version = 18;
    const p = testInfo.outputPath('ws-v18.json');
    fs.writeFileSync(p, JSON.stringify(ws));
    await page.setInputFiles('#fileInput', p);
    await expect(page.locator('#confirmModal')).toBeVisible();
    await expect(page.locator('#confirmMessage')).toContainText('format version 18');
  });
  // A v13 document (fmGraph's boards and the Excel layout) and a v14 one keeping its showcase
  // (phase V3 of the showcase viewer) load without a question; the showcase changes nothing here.
  test('ws-v13 and a v14 workspace with a showcase load without a question', async ({ page }, testInfo) => {
    await page.setInputFiles('#fileInput', file('ws-v13'));
    await expect(loadStatus(page)).toHaveClass(/ok/);
    await expect(page.locator('#confirmModal')).toBeHidden();
    const ws = Object.assign(readFixture('formats', 'ws-v13.json'), { version: 14, showcase: readFixture('formats', 'showcase-v1.json') });
    const p = testInfo.outputPath('ws-v14-showcase.json');
    fs.writeFileSync(p, JSON.stringify(ws));
    await page.setInputFiles('#fileInput', p);
    await expect(loadStatus(page)).toHaveClass(/ok/);
    await expect(page.locator('#confirmModal')).toBeHidden();
  });
});
