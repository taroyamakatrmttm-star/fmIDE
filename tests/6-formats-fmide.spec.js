// 6. File formats — fmIDE: current, legacy, newer-version and wrong-kind files.
const fs = require('fs');
const { test, expect, fixture, readFixture } = require('./helpers/apps');
const F = require('./helpers/fmide');

const file = (name) => fixture('formats', name + '.json');
const canvasNames = (page) => page.evaluate(() => fm.canvases().map(c => c.name));

// Give the starting canvas a distinctive name, so a load (or not) is visible.
async function markStart(page){
  await page.evaluate(() => fm.renameCanvas({ canvas: '@current', name: 'Before load' }));
  expect(await canvasNames(page)).toEqual(['Before load']);
}

test.beforeEach(async ({ page }) => {
  await F.openFmIDE(page);
  await markStart(page);
});

for(const name of ['sys-current', 'sys-legacy']){
  test(`${name} loads via Load System`, async ({ page }) => {
    await F.importViaCommand(page, 'loadSystem', file(name));
    const seen = await F.acceptAll(page);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatch(/^Load this system\?/);
    expect(await canvasNames(page)).toEqual(['Revenue Model']);
    expect(await page.evaluate(() => fm.nodes().length)).toBeGreaterThan(0);
  });
}

// A newer system is v10 since system v9 (phase E2b, the operator choose)
// became current.
test('sys-newer-v10 asks first: Cancel keeps the current canvases, OK opens it', async ({ page }) => {
  await F.importViaCommand(page, 'loadSystem', file('sys-newer-v10'));
  const text = await F.dialogText(page);
  expect(text).toContain('newer version');
  expect(text).toContain('format version 10');
  await F.cancelDialog(page);
  await expect(page.locator('.modal-box')).toHaveCount(0);
  expect(await canvasNames(page)).toEqual(['Before load']);

  await F.importViaCommand(page, 'loadSystem', file('sys-newer-v10'));
  const seen = await F.acceptAll(page);
  expect(seen[0]).toContain('format version 10');
  expect(seen[1]).toMatch(/^Load this system\?/);
  expect(await canvasNames(page)).toEqual(['Revenue Model']);
});

const WRONG_KIND = [
  ['loadSystem', 'templates', /^That is an fmIDE templates file, not a system\. Open it with Templates → Import Templates\.$/],
  ['loadModule', 'sys-current', /^That is an fmIDE system, not a module\./],
  ['loadSystem', 'mapping', /ExcelExporter/],
  ['loadSystem', 'map-legacy', /^That is an ExcelExporter mapping file — open it in ExcelExporter/], // saved before kinds were written
  ['loadSystem', 'preferences', /^That is an fmIDE preferences file, not a system\. Open it with File → Import Preferences\.$/],
  ['loadSystem', 'functions', /^That is an fmIDE functions file, not a system\. Open it with Functions → Import Functions\.$/],
  ['loadSystem', 'excel-style', /^That is an ExcelExporter Excel style file — import it in ExcelExporter/],
  ['loadSystem', 'module-layouts', /^That is an ExcelExporter module layouts file — import it in ExcelExporter/],
  // Phase V3 of the showcase viewer: a showcase file and an fmGraph board file say where they open.
  ['loadSystem', 'showcase-v1', /^That is a showcase: it says what a showcase viewer shows\. Open it in fm\w+ \(fm\w+\.html\) together with its model\.$/], // (the apps as words: group 74)
  // (The board file's app is matched as a word, so this file isn't counted as opening it: group 74.)
  ['loadSystem', 'board-v12', /^That is an fm\w+ board file — open it in fm\w+ \(Boards → Import\)\.$/],
];
for(const [command, name, message] of WRONG_KIND){
  test(`${name} via ${command} is rejected with a message`, async ({ page }) => {
    await F.importViaCommand(page, command, file(name));
    const text = await F.dialogText(page);
    expect(text).toMatch(message);
    await F.dismissMessage(page);
    await expect(page.locator('.modal-box')).toHaveCount(0);
    expect(await canvasNames(page)).toEqual(['Before load']);
  });
}

test('templates via the Templates dialog: one question up front, then both import', async ({ page }) => {
  await F.importViaDialog(page, 'openTemplates', '⇧ Import Templates', file('templates'));
  const questions = page.locator('.modal-box', { has: page.locator('button.danger') });
  await expect(questions).toHaveCount(1);
  const text = await questions.locator('p').first().textContent();
  expect(text).toContain('"Future T"');
  expect(text).toContain('newer fmIDE');
  await questions.locator('button.danger').click();
  // No further question.
  await page.waitForTimeout(300);
  await expect(page.locator('.modal-box', { has: page.locator('button.danger') })).toHaveCount(0);
  const list = page.locator('.modal-box .template-list button');
  await expect(list).toHaveCount(2);
  const names = await list.allInnerTexts();
  expect(names.map(n => n.split('\n')[0]).sort()).toEqual(['Future T', 'Good T']);
});

test('shortcuts-v1: old combos are upgraded', async ({ page }) => {
  await F.importViaDialog(page, 'openShortcuts', '⇧ Import Shortcuts', file('shortcuts-v1'));
  const message = page.locator('.modal-box', { hasText: 'Imported 2 shortcut bindings.' });
  await expect(message).toBeVisible();
  await message.locator('button', { hasText: /^OK$/ }).click();
  const shortcuts = await page.evaluate(() => Object.fromEntries(fm.commands().filter(c => ['openShortcuts', 'openMacros'].includes(c.id)).map(c => [c.id, c.shortcut])));
  expect(shortcuts).toEqual({ openShortcuts: 'Mod+Shift+K', openMacros: 'Mod+Alt+M' });
});

test('macros-bare (a bare array) imports', async ({ page }) => {
  await F.importViaDialog(page, 'openMacros', '⇧ Import', file('macros-bare'), { newBox: false });
  const builder = page.locator('.modal-box.macro-box');
  await expect(builder).toContainText('Imported 1 macro.');
  await expect(builder).toContainText('Bare List Macro');
});

for(const name of ['sys-newer-v5', 'sys-newer-v6', 'sys-newer-v7']){
  test(`${name} is now a current file: no question before "Load this system?"`, async ({ page }) => {
    await F.importViaCommand(page, 'loadSystem', file(name));
    const seen = await F.acceptAll(page);
    expect(seen[0]).toMatch(/^Load this system\?/);
    expect(await canvasNames(page)).toEqual(['Revenue Model']);
  });
}

// Files from before function definitions (workspace v3, module v2, templates v3), from
// before the operators of phase E1 (workspace v4, module v3, templates v4) and from before
// those of phase E2a (workspace v8, system v7, module v5, templates v7) or E2b (workspace v9, system v8, module v6, templates v8) still open, and
// are saved in the current versions (workspace v16 since simplify for inputs, system v9 and module v7 since phase E2b); a
// workspace v10 (before fmGraph's boards), v11 (before boards on templates, step 15 G5a), v12 (before the Excel layout) and
// v13 (before the showcase) and v14 (before recipe links) and v15 (before simplify for inputs) and v16 (before a system template's Excel layout) too.
for(const [name, sys] of [['ws-v3', 'v4'], ['ws-v4', 'v5'], ['ws-v8', 'v7'], ['ws-v9', 'v8'], ['ws-v10', 'v9'], ['ws-v11', 'v9'], ['ws-v12', 'v9'], ['ws-v13', 'v9'], ['ws-v14', 'v9'], ['ws-v15', 'v9'], ['ws-v16', 'v9']]){
test(`${name} imports, with its ${sys} system and its templates, and exports as v17`, async ({ page }) => {
  await F.importViaCommand(page, 'importWorkspace', file(name));
  const seen = await F.acceptAll(page);
  expect(seen[0]).toMatch(/^Import this workspace\?/);
  expect(await canvasNames(page)).toEqual(['Revenue Model']);
  const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.exportWorkspace()));
  expect(data.version).toBe(17);
  expect(data.system.version).toBe(9);
  expect(data.functions).toEqual([]);
  expect(data.system).not.toHaveProperty('functions');
  expect(data.templates.map(t => t.name)).toEqual(expect.arrayContaining(['Income Statement', 'Balance Sheet']));
});
}

for(const name of ['module-v2', 'module-v3', 'module-v5', 'module-v6']){
test(`${name} loads and calculates; saved again it is a v7 module`, async ({ page }) => {
  await page.evaluate(() => fm.clearCanvas());
  await F.importViaCommand(page, 'loadModule', file(name));
  await F.acceptAll(page);
  expect(await page.evaluate(() => fm.getValue('Profit'))).toBe(40);
  const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.command('saveModule')));
  expect(data.version).toBe(7);
  expect(data).not.toHaveProperty('functions');
});
}

// Phases E2a and E2b raised the versions (system 8 then 9, module 6 then 7, workspace 9 then
// 10, templates 8 then 9): files saved in the versions before open without a question.
for(const [sys, before] of [['sys-newer-v7', 'E2a'], ['sys-newer-v8', 'E2b']]){
test(`${sys} (from before phase ${before}) loads without a question and saves as v9`, async ({ page }) => {
  await F.importViaCommand(page, 'loadSystem', file(sys));
  const seen = await F.acceptAll(page);
  expect(seen[0]).toMatch(/^Load this system\?/);
  const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.command('saveSystem')));
  expect(data.version).toBe(9);
});
}
for(const [name, before] of [['templates-v7', 'E2a'], ['templates-v8', 'E2b'], ['templates-v9', 'G5a'], ['templates-v10', 'recipe links'], ['templates-v11', 'a system template\'s Excel layout']]){
test(`${name} (from before phase ${before}) imports without a question and exports as v12`, async ({ page }) => {
  await F.importViaDialog(page, 'openTemplates', '⇧ Import Templates', file(name));
  await F.dismissMessage(page);
  const { data } = await F.downloadJson(page, () => page.locator('.modal-box.template-box button', { hasText: '⇩ Export Templates' }).click());
  expect(data.version).toBe(12);
  expect(data.templates.map(t => t.name)).toEqual(expect.arrayContaining(['Income Statement']));
  data.templates.forEach(t => expect(t.data.version).toBe(7));
});
}

for(const name of ['templates-v3', 'templates-v4']){
test(`${name} imports through the Templates window`, async ({ page }) => {
  await F.importViaDialog(page, 'openTemplates', '⇧ Import Templates', file(name));
  await expect(page.locator('.modal-box .template-list button', { hasText: 'Income Statement' })).toHaveCount(1);
});
}

test('ws-nested-newer-v10: one question up front, then the normal import confirm', async ({ page }) => {
  await F.importViaCommand(page, 'importWorkspace', file('ws-nested-newer-v10'));
  const seen = await F.acceptAll(page);
  expect(seen[0]).toMatch(/^Its system was saved by a newer fmIDE/);
  expect(seen[1]).toMatch(/^Import this workspace\?/);
  expect(seen.slice(2)).toEqual(['Workspace imported.']);
  expect(await canvasNames(page)).toEqual(['Revenue Model']);
});

// Step 11a: the Excel look moved to ExcelExporter. Older files open; the Excel-only roles
// (Links, Headers, Section Headers, Labels, Notes) and the Excel-only style settings
// (keepColours, border.sides, font.excelDefaultSize) are dropped; the rest of every style —
// the canvas look and the number formats — stays.
const EXCEL_ONLY = /keepColours|"sides"|excelDefaultSize/;
const CANVAS_ROLES = ['Inputs', 'Calculations'];
function expectCanvasLookKept(style){
  expect(style).toEqual({ numberFormat: { kind: 'currency', decimals: 2, currencySymbol: '$' }, fill: '#fde68a',
    border: { color: '#b45309', width: 2, style: 'solid' }, font: { family: '', size: 16, weight: '700', color: '#7c2d12' } });
}
function expectPresetsClean(presets){
  expect(presets.map(p => p.name)).toEqual([...CANVAS_ROLES, 'Highlight']);
  expect(JSON.stringify(presets)).not.toMatch(EXCEL_ONLY);
  // What isn't Excel-only stays: the Inputs role's number format, Highlight's canvas look.
  expect(presets[0].style.numberFormat).toEqual({ kind: 'number', decimals: 1, currencySymbol: '$' });
  expect(presets[0].style.font.size).toBe(14);
  expect(presets[2].style.fill).toBe('#fde68a');
}

test('sys-v6-excel-settings: opens; saved again it is v9, without the Excel-only roles and settings', async ({ page }) => {
  await F.importViaCommand(page, 'loadSystem', file('sys-v6-excel-settings'));
  const seen = await F.acceptAll(page);
  expect(seen[0]).toMatch(/^Load this system\?/);
  expect(await page.evaluate(() => fm.getValue('Revenue'))).toBe(50);
  const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.command('saveSystem')));
  expect(data.version).toBe(9);
  expect(JSON.stringify(data)).not.toMatch(EXCEL_ONLY);
  // Load System leaves your presets as they are: fmIDE's own roles, only the two canvas ones now.
  expect(data.formatPresets.map(p => p.name)).toEqual(CANVAS_ROLES);
  expectCanvasLookKept(data.canvases[0].nodes.find(n => n.id === 'n22').style);
});

test('module-v4-excel-settings: opens; saved again it is v7, without the Excel-only settings', async ({ page }) => {
  await page.evaluate(() => fm.clearCanvas());
  await F.importViaCommand(page, 'loadModule', file('module-v4-excel-settings'));
  await F.acceptAll(page);
  expect(await page.evaluate(() => fm.getValue('Revenue'))).toBe(50);
  const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.command('saveModule')));
  expect(data.version).toBe(7);
  expect(JSON.stringify(data)).not.toMatch(EXCEL_ONLY);
  expectCanvasLookKept(data.nodes.find(n => n.text.startsWith('Revenue')).style);
});

test('ws-v6-excel-settings: imports; its system, template and presets lose the Excel-only settings (saved as workspace 10)', async ({ page }) => {
  await F.importViaCommand(page, 'importWorkspace', file('ws-v6-excel-settings'));
  const seen = await F.acceptAll(page);
  expect(seen[0]).toMatch(/^Import this workspace\?/);
  const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.exportWorkspace()));
  expect(data.version).toBe(17);
  expect(data.system.version).toBe(9);
  expect(JSON.stringify(data)).not.toMatch(EXCEL_ONLY);
  expectPresetsClean(data.formatPresets);
  const t = data.templates.find(x => x.name === 'Styled Revenue');
  expect(t.data.version).toBe(7);
  expectCanvasLookKept(t.data.nodes.find(n => n.text.startsWith('Revenue')).style);
});

test('format-presets-v1-excel-roles: imports without the Excel-only roles; exported again it is v2', async ({ page }) => {
  await F.importViaDialog(page, 'openFormats', '⇧ Import Presets', file('format-presets-v1-excel-roles'));
  await expect(page.locator('.modal-box', { hasText: 'Imported 3 format presets.' })).toBeVisible();
  await F.dismissMessage(page);
  const names = await page.locator('.modal-box .picker-row strong').allTextContents();
  for(const role of ['Links', 'Headers', 'Section Headers', 'Labels', 'Notes']) expect(names).not.toContain(role);
  expect(names).toContain('Highlight');
  const { data } = await F.downloadJson(page, () => page.locator('.modal-box button', { hasText: '⇩ Export Presets' }).click());
  expect(data.version).toBe(2);
  expect(JSON.stringify(data)).not.toMatch(EXCEL_ONLY);
});

test('the Excel-only settings given to fm.setStyle are dropped; the rest is kept', async ({ page }) => {
  await page.evaluate(() => fm.clearCanvas());
  await page.evaluate(() => fm.createRect({ name: 'Price', value: 10, x: 60, y: 60 }));
  await page.evaluate(() => fm.setStyle('Price', { numberFormat: { kind: 'percent', decimals: 1, currencySymbol: '$' }, fill: '#fde68a',
    border: { color: '#b45309', width: 2, style: 'solid', sides: ['bottom'] }, font: { family: '', size: 16, weight: '700', color: '#7c2d12', excelDefaultSize: true }, keepColours: true }));
  const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.command('saveModule')));
  const style = data.nodes.find(n => n.text.startsWith('Price')).style;
  expect(style).toEqual({ numberFormat: { kind: 'percent', decimals: 1, currencySymbol: '$' }, fill: '#fde68a',
    border: { color: '#b45309', width: 2, style: 'solid' }, font: { family: '', size: 16, weight: '700', color: '#7c2d12' } });
});

test('autosave survives a reload', async ({ page }) => {
  await page.evaluate(() => fm.renameCanvas({ canvas: '@current', name: 'Persisted Canvas' }));
  await page.reload();
  await page.waitForFunction(() => window.fm && typeof window.fm.canvases === 'function');
  expect(await canvasNames(page)).toEqual(['Persisted Canvas']);
});

test('Import Workspace replaces presets with the same name and keeps the others', async ({ page }, testInfo) => {
  // The user's own setup: default roles plus a preset of their own.
  const mine = testInfo.outputPath('user-workspace.json');
  require('fs').writeFileSync(mine, JSON.stringify({
    kind: 'fmIDE-workspace', version: 1,
    system: readFixture('formats', 'sys-current.json'),
    formatPresets: [{ id: 'fmtUser', name: 'User Only', style: { fill: '#123456' } }]
  }));
  await F.importViaCommand(page, 'importWorkspace', mine);
  await F.acceptAll(page);
  // A workspace whose roles were edited (Inputs fill #fff7ed).
  await F.importViaCommand(page, 'importWorkspace', fixture('models', 'roles-workspace-edited.json'));
  await F.acceptAll(page);
  const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.exportWorkspace()));
  const named = (n) => data.formatPresets.filter(p => p.name === n);
  expect(named('Inputs')).toHaveLength(1);
  expect(named('Inputs')[0].style.fill).toBe('#fff7ed');
  expect(named('User Only')).toHaveLength(1);
  expect(named('User Only')[0].style.fill).toBe('#123456');
  expect(named('Calculations')).toHaveLength(1);
  // Since step 11a the Excel-only roles are ExcelExporter's: the file's are dropped.
  for(const role of ['Links', 'Headers', 'Section Headers', 'Labels', 'Notes']) expect(named(role)).toHaveLength(0);
});

// Plugs (system v3, module v2): older files held one `plug` name per rectangle.
const valueOn = (page, canvas, name) => page.evaluate(([c, n]) => { fm.switchCanvas(c); return fm.getValue({ node: n }); }, [canvas, name]);
// Every rectangle as saved by File → Save System ("Canvas::Name" → node).
async function savedNodes(page){
  const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.command('saveSystem')));
  const nodes = {};
  data.canvases.forEach(c => c.nodes.forEach(n => { if(n.type === 'value') nodes[c.name + '::' + n.text.split('\n')[0]] = n; }));
  return { data, nodes };
}
const plugsOfNode = async (page, ref) => (await savedNodes(page)).nodes[ref].plugs;

test.describe('plugs: files from before a rectangle could have several', () => {
  test('a v2 system opens with its plug as a one-name list and still wires up; it saves in the current version', async ({ page }) => {
    await F.importViaCommand(page, 'loadSystem', file('sys-v2-plug'));
    await F.acceptAll(page);
    expect(await plugsOfNode(page, 'Tax::Income Tax')).toEqual(['Income Tax']);
    expect((await savedNodes(page)).nodes['Tax::Income Tax']).not.toHaveProperty('plug');
    expect(await plugsOfNode(page, 'Tax::Other')).toEqual([]);
    expect(await valueOn(page, 'Income Statement', 'Income Tax expense')).toBe(30);

    const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.command('saveSystem')));
    expect(data.version).toBe(9);
    const tax = data.canvases.find(c => c.name === 'Tax').nodes.find(n => /^Income Tax/.test(n.text));
    expect(tax.plugs).toEqual(['Income Tax']);
    expect(tax).not.toHaveProperty('plug');
  });

  test('a v1 module opens with its plugs upgraded', async ({ page }) => {
    await page.evaluate(() => fm.clearCanvas());
    await F.importViaCommand(page, 'loadModule', file('module-v1-plug'));
    await F.acceptAll(page);
    const canvas = await page.evaluate(() => fm.canvases().find(c => c.active).name);
    const { nodes } = await savedNodes(page);
    const byName = (n) => nodes[canvas + '::' + n];
    expect(byName('Gold Revenue').plugs).toEqual(['Revenue']);
    expect(byName('Silver Revenue').plugs).toEqual([]);
    for(const n of ['Gold Revenue', 'Silver Revenue', 'Copper Revenue']) expect(byName(n)).not.toHaveProperty('plug');
  });

  test('a v1 module inside a templates file is upgraded when inserted', async ({ page }, testInfo) => {
    const path = testInfo.outputPath('plug-templates.json');
    fs.writeFileSync(path, JSON.stringify({ version: 1, kind: 'fmIDE-templates',
      templates: [{ name: 'Revenue lines', kind: 'module', data: JSON.parse(fs.readFileSync(file('module-v1-plug'), 'utf8')) }] }));
    await F.importViaDialog(page, 'openTemplates', '⇧ Import Templates', path);
    await expect(page.locator('.modal-box .template-list button', { hasText: 'Revenue lines' })).toHaveCount(1);
    await page.evaluate(() => { fm.clearCanvas(); fm.insertTemplate('Revenue lines', 'here'); });
    const canvas = await page.evaluate(() => fm.canvases().find(c => c.active).name);
    expect(await plugsOfNode(page, canvas + '::Gold Revenue')).toEqual(['Revenue']);
  });
});

// Where items came from (step 8, phase 8b): templates v6, workspace v6 and functions v2 may
// carry `origin`. Files from before (templates v5, workspace v5, functions v1) had none: they
// open without a question, change nothing, and save in the new versions without an origin.
test.describe('origin: files from before templates v6, workspace v6 and functions v2', () => {
  test('ws-v5 imports with its templates and function library, and exports as the current version without origins', async ({ page }) => {
    await F.importViaCommand(page, 'importWorkspace', file('ws-v5'));
    const seen = await F.acceptAll(page);
    expect(seen[0]).toMatch(/^Import this workspace\?/);
    expect(await canvasNames(page)).toEqual(['Revenue Model']);
    const { data } = await F.downloadJson(page, () => page.evaluate(() => fm.exportWorkspace()));
    expect(data.version).toBe(17);
    expect(data.functions.map(d => d.family + '@' + d.version)).toEqual(['family-margin@1', 'family-margin@2', 'family-profit@1']);
    expect(data.templates.map(t => t.name)).toEqual(expect.arrayContaining(['Income Statement', 'Balance Sheet', 'Cash Flow']));
    expect(JSON.stringify(data)).not.toContain('"origin"');
  });

  test('templates-v5 imports; the Templates window exports it as v9, the same templates, without origins', async ({ page }) => {
    await F.importViaDialog(page, 'openTemplates', '⇧ Import Templates', file('templates-v5'));
    await F.dismissMessage(page);
    const { data } = await F.downloadJson(page, () => page.locator('.modal-box.template-box button', { hasText: '⇩ Export Templates' }).click());
    expect(data.kind).toBe('fmIDE-templates');
    expect(data.version).toBe(12);
    const was = readFixture('formats', 'templates-v5.json').templates;
    expect(data.templates.map(t => [t.name, t.family, t.version, t.versionId])).toEqual(was.map(t => [t.name, t.family, t.version, t.versionId]));
    expect(JSON.stringify(data)).not.toContain('"origin"');
  });

  test('a v1 functions file imports without a question and exports as v2, unchanged, without origins', async ({ page }) => {
    const v1 = readFixture('formats', 'functions.json');
    expect(v1.version).toBe(1);
    expect(await page.evaluate((f) => fm.importFunctions(f), v1)).toEqual({ added: 3, present: 0, renumbered: 0 });
    const out = await page.evaluate(() => fm.exportFunctions({ download: false }));
    expect(out.version).toBe(2);
    expect(out.functions).toEqual(v1.functions);
    expect((await page.evaluate(() => fm.getFunction('Margin@1'))).origin).toBeNull();
  });

  test('a v2 functions file (what "newer" meant before) is now a current file: no question', async ({ page }) => {
    await F.importViaDialog(page, 'openFunctions', '⇧ Import Functions', fixture('functions', 'library-newer-v2.json'));
    expect(await F.dialogText(page)).toBe('Imported 3 function versions.');
  });

  // Templates file v12 is current since a system template's Excel layout: a newer one is v13.
  test('a templates file from a newer fmIDE (version 13) asks first', async ({ page }, testInfo) => {
    const newer = Object.assign(readFixture('formats', 'templates-v5.json'), { version: 13 });
    const p = testInfo.outputPath('templates-v13.json');
    fs.writeFileSync(p, JSON.stringify(newer));
    await F.importViaDialog(page, 'openTemplates', '⇧ Import Templates', p);
    expect(await F.dialogText(page)).toMatch(/^This templates file was saved by a newer version of fmIDE \(format version 13; this fmIDE reads up to version 12\)/);
  });
});

// Workspace v14 (phase V3 of the showcase viewer, docs/viewer-brief.md): a document may keep its
// showcase, `showcase` — what its viewer shows — so making the viewer again remembers every
// choice. fmIDE keeps it as a showcase for one model, read with the showcase's own checks.
test.describe('workspace v14: the document keeps its showcase', () => {
  const workspaceWith = (extra) => Object.assign(readFixture('formats', 'ws-v13.json'), { version: 14 }, extra);
  async function importWorkspace(page, testInfo, data, name = 'ws.json'){
    const p = testInfo.outputPath(name);
    fs.writeFileSync(p, JSON.stringify(data));
    await F.importViaCommand(page, 'importWorkspace', p);
    return F.acceptAll(page);
  }
  const exported = async (page) => (await F.downloadJson(page, () => page.evaluate(() => fm.exportWorkspace()))).data;
  // New and Open ask first about the unsaved changes: Don't save, then (Open) pick the file.
  async function discarding(page, command, file){
    const dontSave = page.locator('#saveChangesDialog button', { hasText: "Don't save" });
    if(!file){
      await page.evaluate((c) => fm.command(c), command);
      await dontSave.click();
      return;
    }
    await page.evaluate((c) => fm.command(c), command);
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), dontSave.click()]);
    await chooser.setFiles(file);
  }

  test('ws-v13 keeps its boards and Excel layout and has no showcase; saved again it is v14', async ({ page }) => {
    await F.importViaCommand(page, 'importWorkspace', file('ws-v13'));
    await F.acceptAll(page);
    const data = await exported(page);
    expect(data.version).toBe(17);
    expect(data.graphBoards).toEqual(readFixture('formats', 'ws-v13.json').graphBoards);
    expect(data.excelLayout).toEqual(readFixture('formats', 'ws-v13.json').excelLayout);
    expect(data).not.toHaveProperty('showcase');
  });

  test('a showcase is kept through Import Workspace, the autosave and Open; New clears it', async ({ page }, testInfo) => {
    const showcase = readFixture('formats', 'showcase-v1.json');
    await importWorkspace(page, testInfo, workspaceWith({ showcase }));
    let data = await exported(page);
    expect(data.showcase).toMatchObject({ kind: 'fmIDE-showcase', version: 2, id: 'loan-basics', title: 'How a loan is repaid', // kept as the current version
      author: 'A teacher', licence: 'CC BY 4.0', mark: false, canvases: { show: ['c1', 'c3'], start: 'c3' },
      play: { from: 'Base', to: 'High rate' }, periods: { mode: 'range', from: 0, to: 9 }, excel: { file: 'Loan basics.xlsx' } });
    expect(data.showcase.boards).toEqual(showcase.boards);
    await page.reload();
    await page.waitForFunction(() => window.fm && typeof window.fm.canvases === 'function');
    expect((await exported(page)).showcase.id).toBe('loan-basics');
    await discarding(page, 'newDocument');
    expect(await exported(page)).not.toHaveProperty('showcase');
    await page.evaluate(() => fm.renameCanvas({ canvas: '@current', name: 'Changed' }));
    const p = testInfo.outputPath('Loan.fmide');
    fs.writeFileSync(p, JSON.stringify(workspaceWith({ showcase })));
    await discarding(page, 'openDocument', p);
    await expect.poll(() => canvasNames(page)).toEqual(['Revenue Model']);
    expect((await exported(page)).showcase.title).toBe('How a loan is repaid');
    // A system file opened as a document has no showcase.
    await page.evaluate(() => fm.renameCanvas({ canvas: '@current', name: 'Changed again' }));
    await discarding(page, 'openDocument', file('sys-current'));
    await expect.poll(() => canvasNames(page)).toEqual(['Revenue Model']);
    expect(await exported(page)).not.toHaveProperty('showcase');
  });

  test('a showcase that is not one is dropped; markup in it stays text, never run', async ({ page }, testInfo) => {
    const evil = '<img src=x onerror="window.__pwned=1"></script><!--';
    for(const showcase of [
      { kind: 'fmIDE-showcase', version: 1, form: 'recipe', title: '{model}' },            // the recipe form is for many models
      { kind: 'fmIDE-graph-board', version: 13, boards: [] },                             // another kind
      'a showcase', [1, 2, 3],
      { kind: 'fmIDE-showcase', version: 1, title: 'x'.repeat(2 * 1024 * 1024) },        // too big
    ]){
      await importWorkspace(page, testInfo, workspaceWith({ showcase }));
      expect(await exported(page)).not.toHaveProperty('showcase');
    }
    await importWorkspace(page, testInfo, workspaceWith({ showcase: { kind: 'fmIDE-showcase', version: 1, id: 'Not an id!', title: evil, description: 7 } }));
    const kept = (await exported(page)).showcase;
    expect(kept.title).toBe(evil.slice(0, 80));
    expect(kept).not.toHaveProperty('id');
    expect(kept.description).toBe('7');
    expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
  });

  test('a showcase from a newer viewer format is kept as it came', async ({ page }, testInfo) => {
    const showcase = { kind: 'fmIDE-showcase', version: 3, title: 'Later', somethingNew: [1] }; // 2 is current since Simplify to the sliders
    await importWorkspace(page, testInfo, workspaceWith({ showcase }));
    expect((await exported(page)).showcase).toEqual(showcase);
  });

  // Workspace v16 is current (simplify for inputs): a newer one is v17.
  test('a v18 workspace asks first', async ({ page }, testInfo) => {
    const p = testInfo.outputPath('ws-v18.json');
    fs.writeFileSync(p, JSON.stringify(workspaceWith({ version: 18 })));
    await F.importViaCommand(page, 'importWorkspace', p);
    expect(await F.dialogText(page)).toMatch(/^This workspace was saved by a newer version of fmIDE \(format version 18; this fmIDE reads up to version 17\)/);
  });

  test('a made showcase viewer (a web page) opened in fmIDE says so', async ({ page }, testInfo) => {
    const p = testInfo.outputPath('loan-basics.html');
    fs.writeFileSync(p, '<!doctype html>\n<html><head><title>x</title></head><body>\n<script type="application/json" id="showcase">{}</script>\n</body></html>\n');
    await F.importViaCommand(page, 'loadSystem', p);
    expect(await F.dialogText(page)).toBe('That is a showcase viewer, a web page: open it in your browser, not in fmIDE.');
    await F.dismissMessage(page);
    await discarding(page, 'openDocument', p);
    expect(await F.dialogText(page)).toBe('That is a showcase viewer, a web page: open it in your browser, not in fmIDE.');
    await F.dismissMessage(page);
    expect(await canvasNames(page)).toEqual(['Before load']);
  });

  test('a showcase file opened as a document says where it opens', async ({ page }) => {
    await discarding(page, 'openDocument', file('showcase-v1'));
    expect(await F.dialogText(page)).toMatch(/^That is a showcase: it says what a showcase viewer shows\. Open it in fm\w+ \(/);
    await F.dismissMessage(page);
    expect(await canvasNames(page)).toEqual(['Before load']);
  });
});
