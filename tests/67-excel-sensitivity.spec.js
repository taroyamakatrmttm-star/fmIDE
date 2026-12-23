// 67. Sensitivity in ExcelExporter (step 16, phase A): the panel, the Inputs tab's moved
// inputs, the Sensitivity tab with its Excel Data Table, the Tornado and Spider tables, the
// numbers written in (fmIDE's calculation with each input moved) and LibreOffice working the
// live Data Table out again — the model's own numbers unchanged, the tables following a Low
// changed in the file.
const fs = require('fs');
const { test, expect, fixture, readFixture } = require('./helpers/apps');
const X = require('./helpers/excel');
const { requireSoffice, recalcDataTables, valueOf } = require('./helpers/soffice');

const IR = () => require('../src/shared/ir.js');
const UPV = 'scenario-unit-price-volume.json'; // Unit Price 10 × Volume 5 = Revenue 50, 10 periods

// The panel: on, the outputs and the inputs to move.
async function turnOn(page){
  if(!(await page.locator('#cfgSensEnabled').isChecked())) await page.click('#cfgSensEnabled');
  await expect(page.locator('#sensOptions')).toBeVisible();
}
async function addOutput(page, label){ await page.selectOption('#sensOutputPick', { label }); }
async function addInput(page, label){ await page.selectOption('#sensVarPick', { label }); }
const varLine = (page, name) => page.locator('#sensVars .sens-line').filter({ hasText: name });
async function setChange(page, name, by, low, high){
  const line = varLine(page, name);
  if(by) await line.locator('select.sens-by').selectOption(by);
  if(low !== undefined){ await line.locator('input.sens-low').fill(String(low)); await line.locator('input.sens-low').dispatchEvent('change'); }
  if(high !== undefined){ await line.locator('input.sens-high').fill(String(high)); await line.locator('input.sens-high').dispatchEvent('change'); }
}
// Unit Price and Volume moved, Revenue watched.
async function setUpUPV(page){
  await X.loadFixtureModel(page, UPV);
  await X.setInputsTab(page, true);
  await turnOn(page);
  await page.click('#btnSensAddAllVars');
  await addOutput(page, 'Revenue — Canvas 1');
  await expect(page.locator('#sensStatus')).toBeEmpty();
}

// The Sensitivity tab's parts, found by their headers.
function sensSheet(wb){
  const name = wb.SheetNames.find(n => /^Sensitivity/.test(n));
  return { name, ws: wb.Sheets[name] };
}
function varHeaderRow(ws){ return X.findRow(ws, 'Input variable', 'B')[0]; }
function colOfValue(ws, row, value){
  return Object.keys(ws).filter(a => /^[A-Z]+\d+$/.test(a) && Number(a.replace(/^[A-Z]+/, '')) === row && ws[a] && ws[a].v === value)
    .map(a => a.replace(/\d+$/, ''));
}
// The Data Table's numbers as written: one list per input, one number per point.
function writtenTable(ws, steps, nVars){
  const head = varHeaderRow(ws);
  const first = colOfValue(ws, head, -steps)[0];
  const out = [];
  for(let i = 0; i < nVars; i++){
    const row = [];
    for(let j = 0; j <= 2 * steps; j++){
      const c = ws[num2col(col2num(first) + j) + (head + 1 + i)];
      row.push(c && typeof c.v === 'number' ? c.v : null);
    }
    out.push(row);
  }
  return { head, first, table: out };
}
function col2num(s){ let n = 0; for(const ch of s) n = n * 26 + ch.charCodeAt(0) - 64; return n; }
function num2col(n){ let s = ''; while(n > 0){ const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
const close = (a, b) => (a === null && b === null) || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)));
function expectTable(got, want){
  expect(got.length).toBe(want.length);
  got.forEach((row, i) => row.forEach((v, j) => {
    if(!close(v, want[i][j])) throw new Error(`table[${i}][${j}] is ${v}, expected ${want[i][j]}\n got ${JSON.stringify(got)}\nwant ${JSON.stringify(want)}`);
  }));
}

// fmIDE's calculation (the shared IR) of `outputOf(results)` with each input moved to each
// point — worked out here, in Node, from the model file.
function expectedTable(system, vars, steps, outputOf){
  const { compileModel, evaluateModel, effectiveLiteral, irNodeIn } = IR();
  const ir = compileModel(system);
  const out = [];
  vars.forEach(v => {
    const node = irNodeIn(ir, v.canvasId, v.nodeId);
    const row = [];
    for(let p = -steps; p <= steps; p++){
      const change = p < 0 ? v.low * -p / steps : v.high * p / steps;
      const saved = node.literal;
      const values = [];
      for(let q = 0; q < ir.periodCount; q++){
        const b = effectiveLiteral(saved, q); const base = b === null ? 0 : b;
        values.push(v.by === 'percent' ? base * (1 + change / 100) : base + change);
      }
      node.literal = { text: saved.text, periodValues: values };
      try{ row.push(outputOf(ir, evaluateModel(ir, { instances: true }))); }
      finally{ node.literal = saved; }
    }
    out.push(row);
  });
  return out;
}
const nodeByName = (system, canvasName, name) => {
  const c = system.canvases.find(x => x.name === canvasName);
  const n = c.nodes.find(x => x.type === 'value' && (x.text || '').split('\n')[0] === name);
  return { canvasId: c.id, nodeId: n.id };
};
const topValue = (canvasId, nodeId, period) => (ir, res) => {
  const v = res[ir.order.findIndex(c => c.id === canvasId)].values[period][nodeId];
  return typeof v === 'number' ? v : null;
};

// A recalculated workbook's Sensitivity tab, read back: value at (row, col letter).
async function recalculated(bytes){
  const out = recalcDataTables({ wb: bytes }).wb;
  return X.readBack(out);
}

test.beforeEach(async ({ page }) => { await X.openExporter(page); });

test('the panel: off at first, the Inputs tab needed, outputs and inputs added, remembered', async ({ page, pageErrors }) => {
  await X.loadFixtureModel(page, UPV);
  await expect(page.locator('#sensitivityPanel h2 .panel-help')).toHaveAttribute('data-topic', 'sensitivity');
  await expect(page.locator('#cfgSensEnabled')).not.toBeChecked();
  await expect(page.locator('#sensOptions')).toBeHidden();
  await turnOn(page);
  await expect(page.locator('#sensStatus')).toContainText('Gather inputs on a separate tab');
  await X.setInputsTab(page, true);
  await expect(page.locator('#sensStatus')).toContainText('Add the inputs to move and at least one output');
  // Only the typed inputs can be moved; any rectangle row can be watched.
  expect(await page.locator('#sensVarPick option').allTextContents()).toEqual(['Add an input…', 'Unit Price — Canvas 1', 'Volume — Canvas 1']);
  expect(await page.locator('#sensOutputPick option').allTextContents()).toEqual(['Add an output…', 'Unit Price — Canvas 1', 'Volume — Canvas 1', 'Revenue — Canvas 1']);
  await addInput(page, 'Volume — Canvas 1');
  await expect(page.locator('#sensStatus')).toContainText('Add at least one output');
  await page.click('#btnSensAddAllVars');
  await expect(page.locator('#sensVars .sens-name')).toHaveText(['1. Volume', '2. Unit Price']);
  await expect(page.locator('#btnSensAddAllVars')).toBeDisabled();
  await addOutput(page, 'Revenue — Canvas 1');
  await expect(page.locator('#sensOutputs .sens-name')).toHaveText(['1. Revenue — Canvas 1']);
  await expect(page.locator('#sensStatus')).toBeEmpty();
  // % by default, −10 to +10; amount starts at −1 to +1.
  await expect(varLine(page, 'Volume').locator('input.sens-low')).toHaveValue('-10');
  await setChange(page, 'Volume', 'amount');
  await expect(varLine(page, 'Volume').locator('input.sens-low')).toHaveValue('-1');
  await expect(varLine(page, 'Volume').locator('input.sens-high')).toHaveValue('1');
  await setChange(page, 'Volume', null, -2.5, 3);
  await page.selectOption('#cfgSensPeriod', { label: '2029' });
  await page.fill('#cfgSensSteps', '99'); await page.locator('#cfgSensSteps').dispatchEvent('change');
  await expect(page.locator('#cfgSensSteps')).toHaveValue('10');
  // × removes; then everything is remembered for this model.
  await varLine(page, 'Unit Price').locator('.sens-remove').click();
  await expect(page.locator('#sensVars .sens-name')).toHaveText(['1. Volume']);
  await page.reload();
  await X.loadFixtureModel(page, UPV);
  await expect(page.locator('#cfgSensEnabled')).toBeChecked();
  await expect(page.locator('#sensVars .sens-name')).toHaveText(['1. Volume']);
  await expect(varLine(page, 'Volume').locator('select.sens-by')).toHaveValue('amount');
  await expect(varLine(page, 'Volume').locator('input.sens-low')).toHaveValue('-2.5');
  await expect(varLine(page, 'Volume').locator('input.sens-high')).toHaveValue('3');
  await expect(page.locator('#cfgSensPeriod')).toHaveValue('2');
  await expect(page.locator('#cfgSensSteps')).toHaveValue('10');
  await expect(page.locator('#sensOutputs .sens-name')).toHaveText(['1. Revenue — Canvas 1']);
  // Leaving a row out of the workbook takes it out of what can be watched.
  expect(pageErrors).toEqual([]);
});

test('the workbook: base rows, the moved inputs, the Sensitivity tab and its Data Table', async ({ page }) => {
  await setUpUPV(page);
  await setChange(page, 'Volume', 'amount', -2, 1);
  const { wb, bytes } = await X.generate(page);
  expect(wb.SheetNames).toEqual(['Inputs', 'Canvas 1', 'Sensitivity', 'Tornado', 'Spider']); // the charts' tabs: phase B
  // Inputs tab (idea 10): each moved input's base row has its name; two rows under it gather
  // the Sensitivity tab's parts, grouped in Excel's outline; its own row reads them.
  const inp = wb.Sheets.Inputs;
  const [base] = X.findRow(inp, 'Unit Price');
  const [price] = X.findRow(inp, 'Unit Price after sensitivity');
  const [volBase] = X.findRow(inp, 'Volume');
  const [vol] = X.findRow(inp, 'Volume after sensitivity');
  expect(price).toBe(base + 3);
  expect(X.formulaOf(inp['A' + price])).toBe('A' + base + '&" after sensitivity"');
  expect(inp['E' + base].v).toBe(10);
  expect(X.text(inp, 'A' + (base + 1))).toBe('% change (Sensitivity)');
  expect(X.text(inp, 'A' + (base + 2))).toBe('Change by amount (Sensitivity)');
  expect(X.formulaOf(inp['E' + (base + 1)])).toBe("'Sensitivity'!$I$16");
  expect(X.formulaOf(inp['E' + (base + 2)])).toBe("'Sensitivity'!$J$16");
  expect(X.formulaOf(inp['E' + price])).toBe('(E' + base + ')*(1+E' + (base + 1) + ')+E' + (base + 2));
  expect(X.formulaOf(inp['N' + vol])).toBe('(N' + volBase + ')*(1+N' + (volBase + 1) + ')+N' + (volBase + 2));
  expect(X.formulaOf(inp['N' + (volBase + 2)])).toBe("'Sensitivity'!$J$17");
  // The Sensitivity tab: controls, outputs, inputs.
  const { ws } = sensSheet(wb);
  expect(ws.C4.v).toBe(1); expect(ws.C5.v).toBe(1); expect(ws.C6.v).toBe(0); expect(ws.C7.v).toBe(0);
  expect(X.formulaOf(ws.C8)).toBe("CHOOSE(MIN(MAX($C$4,1),1),INDEX('Canvas 1'!$E$6:$N$6,1,MIN(MAX($C$5,1),10)))");
  expect(X.formulaOf(ws.B13)).toBe("'Canvas 1'!$A$6");
  const head = varHeaderRow(ws);
  expect(head).toBe(15);
  expect([ws.D16.v, ws.E16.v, ws.F16.v, ws.G16.v]).toEqual(['%', -10, 10, 1]);
  expect([ws.D17.v, ws.E17.v, ws.F17.v, ws.G17.v]).toEqual(['amount', -2, 1, 1]);
  expect(X.formulaOf(ws.H16)).toBe('IF($C$6=$A16,IF($C$7<0,$E16*(-$C$7)/5,$F16*$C$7/5),0)');
  // The Data Table: its definition in the file, and fmIDE's numbers written in.
  const parts = Object.entries(await X.unzip(bytes));
  // The gathering rows are grouped (shown, foldable with the − button on the input's own row).
  const inputsXml = parts.find(([k]) => /worksheets\/sheet1\.xml$/.test(k))[1];
  expect(inputsXml).toContain('outlineLevelRow="1"');
  const grouped = [...inputsXml.matchAll(/<row r="(\d+)" outlineLevel="1"/g)].map(m => Number(m[1]));
  expect(grouped).toEqual([base + 1, base + 2, volBase + 1, volBase + 2]);
  expect(X.formulaOf(ws.B16)).toBe("'Inputs'!$A$" + base); // the input's name: its base row
  const sheetXml = parts.find(([k, v]) => /worksheets\/sheet3\.xml$/.test(k))[1];
  expect(sheetXml).toContain('<f t="dataTable" ref="N16:X17" dt2D="1" dtr="1" r1="C7" r2="C6"/>');
  expect(X.formulaOf(ws.M15)).toBe('$C$8');
  const { table } = writtenTable(ws, 5, 2);
  expectTable(table, [
    [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55],
    [30, 34, 38, 42, 46, 50, 52, 54, 56, 58, 60],
  ]);
  // Tornado and Spider tables read it.
  expect(X.formulaOf(ws.B21)).toMatch(/^IFERROR\(INDEX\(\$K\$16:\$K\$17,MATCH\(\$A21,\$AC\$16:\$AC\$17,0\)\),""\)$/);
  expect(X.formulaOf(ws.N24)).toBe('IF($G$16=1,N16,NA())');
});

test('LibreOffice works the live Data Table out: the model unchanged, the tables following the file', async ({ page }, testInfo) => {
  requireSoffice(test);
  testInfo.setTimeout(180_000);
  await setUpUPV(page);
  await setChange(page, 'Volume', 'amount', -2, 1);
  const { wb, bytes } = await X.generate(page);
  let book = await recalculated(bytes);
  let ws = book.getWorksheet('Sensitivity');
  // (A formula giving "" reads back as nothing.)
  const row = (r, from, n) => Array.from({ length: n }, (_, j) => { const v = valueOf(ws.getCell(r, from + j)); return v === undefined || v === null ? '' : v; });
  expectTable([row(16, 14, 11), row(17, 14, 11)], [
    [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55],
    [30, 34, 38, 42, 46, 50, 52, 54, 56, 58, 60],
  ]);
  // The model's own numbers, with nothing moved.
  expect(valueOf(book.getWorksheet('Canvas 1').getCell('E6'))).toBe(50);
  expect(valueOf(ws.getCell('C8'))).toBe(50);
  expect(valueOf(ws.getCell('D6'))).toBe('OK - the model shows its own numbers');
  // Tornado: Volume moves Revenue most (−20 / +10), so it is first.
  expect([20, 21].map(r => row(r, 1, 4))).toEqual([[1, 'Volume (-2 / +1)', -20, 10], [2, 'Unit Price (-10% / +10%)', -5, 5]]);
  expect(row(23, 14, 3)).toEqual([-1, -0.8, -0.6]);

  // Change the file as a person would in Excel: Unit Price's Low −50%, Volume hidden. The
  // numbers written in are now stale; the Data Table works them out again.
  wb.Sheets.Sensitivity.E16.v = -50;
  wb.Sheets.Sensitivity.G17.v = 0;
  book = await recalculated(await X.writeWithApp(page, wb));
  ws = book.getWorksheet('Sensitivity');
  expect(row(16, 14, 6)).toEqual([25, 30, 35, 40, 45, 50]);
  expect(row(20, 1, 4)).toEqual([1, 'Unit Price (-50% / +10%)', -25, 5]);
  expect(row(21, 2, 3)).toEqual(['', '#N/A', '#N/A']);
  expect(row(25, 14, 2)).toEqual(['#N/A', '#N/A']); // Volume's Spider line: hidden
  expect(valueOf(book.getWorksheet('Canvas 1').getCell('E6'))).toBe(50);
});

test('an input with scenarios: the scenario it picks is what moves', async ({ page }, testInfo) => {
  requireSoffice(test);
  testInfo.setTimeout(180_000);
  await setUpUPV(page);
  // Unit Price gets 3 scenarios (the Tree's row control on the Inputs tab).
  const row = page.locator('#rowGroupsTree .tree-row', { has: page.locator('.scn-ctl') }).filter({ hasText: 'Unit Price' });
  await row.locator('.scn-ctl input[type=checkbox]').check();
  const { wb, bytes } = await X.generate(page);
  const inp = wb.Sheets.Inputs;
  const [price] = X.findRow(inp, 'Unit Price after sensitivity');
  expect(X.findRow(inp, 'Unit Price')).toEqual([]); // no base row: the scenarios are its base
  expect(X.text(inp, 'A' + (price - 3))).toBe('Scenario 3');
  expect(X.text(inp, 'A' + (price - 2))).toBe('% change (Sensitivity)');
  expect(X.formulaOf(inp['E' + price])).toBe("(INDEX(E" + (price - 5) + ":E" + (price - 3) + ",MIN(MAX($C" + price + ",1),3)))*(1+E" + (price - 2) + ")+E" + (price - 1));
  // Without a base row, the other tabs write its name as text.
  const [named] = X.findRow(wb.Sheets.Scenarios, 'Unit Price');
  expect(wb.Sheets.Scenarios['A' + named].f).toBeUndefined();
  expect(X.text(wb.Sheets.Sensitivity, 'B16')).toBe('Unit Price');
  const book = await recalculated(bytes);
  const ws = book.getWorksheet('Sensitivity');
  expect(valueOf(ws.getCell('N16'))).toBe(45);
  expect(valueOf(ws.getCell('X16'))).toBe(55);
  expect(valueOf(book.getWorksheet('Canvas 1').getCell('E6'))).toBe(50);
});

test('a block model: outputs on a canvas and inside a block, as fmIDE works them out', async ({ page }, testInfo) => {
  requireSoffice(test);
  testInfo.setTimeout(180_000);
  const file = 'vertical-depreciation-block.json';
  const system = readFixture('models', file);
  await X.loadFixtureModel(page, file);
  await X.setInputsTab(page, true);
  await turnOn(page);
  // The block's own inputs (Tax rate, inside it) can't be moved.
  expect(await page.locator('#sensVarPick option').allTextContents()).toEqual(['Add an input…', 'Capex — Capex', 'Asset Life — Capex', 'Other — Capex']);
  await page.click('#btnSensAddAllVars');
  await setChange(page, 'Asset Life', 'amount', -2, 3);
  const outs = await page.locator('#sensOutputPick option').allTextContents();
  const inside = outs.find(t => /^Annual Dep — Vintage 2/.test(t));
  expect(inside).toBeTruthy();
  await addOutput(page, 'Grand Total — Capex');
  await addOutput(page, inside);
  await page.selectOption('#cfgSensPeriod', { index: 2 });
  await page.fill('#cfgSensSteps', '2'); await page.locator('#cfgSensSteps').dispatchEvent('change');
  const { wb, bytes } = await X.generate(page);
  const { ws } = sensSheet(wb);
  const vars = [
    Object.assign(nodeByName(system, 'Capex', 'Capex'), { by: 'percent', low: -10, high: 10 }),
    Object.assign(nodeByName(system, 'Capex', 'Asset Life'), { by: 'amount', low: -2, high: 3 }),
    Object.assign(nodeByName(system, 'Capex', 'Other'), { by: 'percent', low: -10, high: 10 }),
  ];
  const gt = nodeByName(system, 'Capex', 'Grand Total');
  const want = expectedTable(system, vars, 2, topValue(gt.canvasId, gt.nodeId, 2));
  const { table } = writtenTable(ws, 2, 3);
  expectTable(table, want);
  // Asset Life moves Grand Total: the lines are not flat.
  expect(new Set(want[1]).size).toBeGreaterThan(1);
  // LibreOffice, live: the same numbers for Grand Total, then (Output 2) for the vintage row.
  let book = await recalculated(bytes);
  let sw = book.getWorksheet('Sensitivity');
  const head = varHeaderRow(ws);
  const live = () => [0, 1, 2].map(i => Array.from({ length: 5 }, (_, j) => valueOf(sw.getCell(head + 1 + i, 14 + j))));
  expectTable(live(), want);
  wb.Sheets.Sensitivity.C4.v = 2; // Output 2, as a person would type it in Excel
  book = await recalculated(await X.writeWithApp(page, wb));
  sw = book.getWorksheet('Sensitivity');
  const host = system.canvases.find(c => c.name === 'Capex');
  const inst = host.nodes.find(n => n.type === 'blockInstance');
  const def = system.canvases.find(c => c.name === 'DepBlock');
  const dep = def.nodes.find(n => (n.text || '').split('\n')[0] === 'Annual Dep');
  const wantInside = expectedTable(system, vars, 2, (ir, res) => {
    const e = res.instances[2].find(x => x.nodeId === dep.id && x.path.length === 1 && x.path[0].nodeId === inst.id && x.path[0].vintage === 2 && !x.combined);
    return e && typeof e.value === 'number' ? e.value : null;
  });
  expectTable(live(), wantInside);
});

test('turned off, the workbook is exactly as it was', async ({ page }) => {
  await X.loadFixtureModel(page, UPV);
  await X.setInputsTab(page, true);
  const before = X.formulasAndValues((await X.generate(page)).wb);
  await turnOn(page);
  await page.click('#btnSensAddAllVars');
  await addOutput(page, 'Revenue — Canvas 1');
  await page.click('#cfgSensEnabled');
  await expect(page.locator('#sensOptions')).toBeHidden();
  expect(X.formulasAndValues((await X.generate(page)).wb)).toEqual(before);
  // On, but with nothing to watch: no Sensitivity tab either (and the panel says why).
  await turnOn(page);
  await page.locator('#sensOutputs .sens-remove').click();
  await expect(page.locator('#sensStatus')).toContainText('Add at least one output');
  expect(X.formulasAndValues((await X.generate(page)).wb)).toEqual(before);
});

test('leaving rows out: an output or input not written is not used', async ({ page }) => {
  await setUpUPV(page);
  // Leave Revenue out of the workbook (☐ Exclude, in the Tree's menu).
  const revenue = page.locator('#rowGroupsTree .tree-row').filter({ hasText: 'Revenue' }).first();
  await revenue.click({ button: 'right' });
  await page.locator('#treeCtxMenu').getByText('☐ Exclude').click();
  await expect(page.locator('#sensOutputs .sens-name.sens-off')).toHaveCount(1);
  await expect(page.locator('#sensStatus')).toContainText('Add at least one output');
  const { wb } = await X.generate(page);
  expect(wb.SheetNames).not.toContain('Sensitivity');
});

test('settings from a mapping file are checked; names are text', async ({ page }, testInfo) => {
  const model = readFixture('models', UPV);
  const sys = model.system;
  sys.canvases[0].nodes.forEach(n => { if(/^Volume/.test(n.text)) n.text = '<img src=x onerror=alert(1)>\n5'; });
  const modelFile = testInfo.outputPath('hostile.json');
  fs.writeFileSync(modelFile, JSON.stringify(model));
  await X.loadModelFile(page, modelFile);
  await X.setInputsTab(page, true);
  await turnOn(page);
  await page.click('#btnSensAddAllVars');
  await expect(page.locator('#sensVars .sens-name').nth(1)).toHaveText('2. <img src=x onerror=alert(1)>');
  await expect(page.locator('#sensitivityPanel img')).toHaveCount(0);
  // Export the layout, spoil its settings, import it back.
  const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
  const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  expect(exported.version).toBe(13); // v5: cfg.sensitivities (step 19 B3); v6: origin and show (B3b); v7: sliders (B4); v8: charts (B5); v9: a lines chart; v10: a row's excelFormat; v11: a Free chart; v12: readable workbooks; v13: the column headings choice
  const realVar = exported.cfg.sensitivities[0].variables[0].row;
  const spoiled = {
    enabled: true, outputs: ['nope', 42, realVar, realVar], period: -5, steps: 99, charts: '<script>',
    variables: [{ row: realVar, by: 'evil', low: 'abc', high: 1e20 }, { row: realVar, by: 'amount', low: 1, high: 2 }, { row: 'missing' }, 'junk',
      ...Array.from({ length: 60 }, (_, i) => ({ row: 'x' + i }))],
  };
  // Names: text, control characters gone, at most 31 characters, none → "Sensitivity n";
  // at most 10 analyses; anything not an object left out.
  exported.cfg.sensitivities = [
    Object.assign({ name: '<img src=x onerror=alert(1)>\n' + 'x'.repeat(40) }, spoiled), 'junk', null,
    ...Array.from({ length: 12 }, (_, i) => ({ name: i === 0 ? 42 : '  ', enabled: i === 1 })),
  ];
  exported.cfg.sensitivity = { enabled: true, outputs: ['ignored'] }; // the copy: never read once the list is there
  const file = testInfo.outputPath('spoiled.json');
  fs.writeFileSync(file, JSON.stringify(exported));
  await page.setInputFiles('#mappingFileInput', file);
  await expect(page.locator('#genStatus .status')).toHaveText('Mapping imported.');
  await expect(page.locator('#sensAnalyses .sens-pick')).toHaveCount(10);
  await expect(page.locator('#sensitivityPanel img')).toHaveCount(0);
  const [again] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
  const back = JSON.parse(fs.readFileSync(await again.path(), 'utf8')).cfg;
  const first = { enabled: true, outputs: [realVar], period: 0, steps: 10, charts: 'tabs',
    variables: [{ row: realVar, by: 'percent', low: -10, high: 1e9 }] };
  expect(back.sensitivities).toHaveLength(10);
  expect(back.sensitivities[0]).toEqual(Object.assign({ name: '<img src=x onerror=alert(1)> ' + 'x'.repeat(2) }, first));
  expect(back.sensitivities.slice(1).map(a => [a.name, a.enabled])).toEqual(
    [['Sensitivity 2', false], ['Sensitivity 3', true]].concat(Array.from({ length: 7 }, (_, i) => ['Sensitivity ' + (i + 4), false])));
  expect(back.sensitivity).toEqual(first);
});

// ---------- Phase B: the charts ----------
async function chartParts(bytes){
  const parts = await X.unzip(bytes);
  const charts = Object.keys(parts).filter(k => /^xl\/charts\/chart\d+\.xml$/.test(k)).sort().map(k => parts[k]);
  return { parts, charts };
}

test('the charts on their own tabs: a Tornado and a Spider reading the Sensitivity tab', async ({ page }, testInfo) => {
  await setUpUPV(page);
  await expect(page.locator('#cfgSensCharts')).toHaveValue('tabs');
  await setChange(page, 'Volume', 'amount', -2, 1);
  // A tab already named Tornado: the chart tab takes the next name.
  const firstTab = page.locator('#tabsBody input[type=text]').nth(1);
  await firstTab.fill('Tornado'); await firstTab.dispatchEvent('change');
  const { wb, bytes } = await X.generate(page);
  expect(wb.SheetNames).toEqual(['Inputs', 'Tornado', 'Sensitivity', 'Tornado 2', 'Spider']);
  expect(wb.Sheets['Tornado 2']['!chartsheet']).toBe(true);
  const { parts, charts } = await chartParts(bytes);
  expect(parts['xl/_rels/workbook.xml.rels']).toContain('Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chartsheet" Target="chartsheets/sheet1.xml"');
  expect(parts['[Content_Types].xml']).toContain('<Override PartName="/xl/chartsheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.chartsheet+xml"/>');
  expect(parts['xl/chartsheets/_rels/sheet1.xml.rels']).toContain('Target="../drawings/drawing1.xml"');
  expect(charts).toHaveLength(2);
  const [tornado, spider] = charts;
  // Tornado: horizontal bars, Low and High overlapping, the largest swing at the top.
  expect(tornado).toContain('<c:barDir val="bar"/>');
  expect(tornado).toContain('<c:overlap val="100"/>');
  expect(tornado).toContain('<c:orientation val="maxMin"/>');
  expect(tornado).toContain("<c:f>'Sensitivity'!$C$9</c:f>");
  expect(tornado).toContain("<c:f>'Sensitivity'!$B$20:$B$21</c:f>");
  expect(tornado).toContain("<c:f>'Sensitivity'!$C$20:$C$21</c:f>");
  expect(tornado).toContain("<c:f>'Sensitivity'!$D$20:$D$21</c:f>");
  // What it shows before Excel recalculates: Volume first (−20 / +10), then Unit Price (−5 / +5).
  expect(tornado).toContain('<c:pt idx="0"><c:v>Volume (-2 / +1)</c:v></c:pt><c:pt idx="1"><c:v>Unit Price (-10% / +10%)</c:v></c:pt>');
  expect(tornado).toContain('<c:pt idx="0"><c:v>-20</c:v></c:pt><c:pt idx="1"><c:v>-5</c:v></c:pt>');
  // Spider: a line per input over every point.
  expect(spider).toContain('<c:lineChart>');
  expect(spider.match(/<c:ser>/g)).toHaveLength(2);
  expect(spider).toContain("<c:f>'Sensitivity'!$N$23:$X$23</c:f>");
  expect(spider).toContain("<c:f>'Sensitivity'!$N$25:$X$25</c:f>");
  expect(spider).toContain('<c:formatCode>+0%;-0%;0%</c:formatCode>');
  // LibreOffice opens it with both charts and their tabs.
  requireSoffice(test);
  testInfo.setTimeout(180_000);
  const book = await recalculated(bytes);
  expect(book.worksheets.map(w => w.name)).toEqual(expect.arrayContaining(['Inputs', 'Tornado', 'Sensitivity']));
  const back = await X.unzip(recalcDataTables({ wb: bytes }).wb);
  expect(Object.keys(back).filter(k => /^xl\/charts\/chart\d+\.xml$/.test(k))).toHaveLength(2);
  // (LibreOffice has no chart tabs of its own: it keeps each as a tab holding the chart.)
  expect(back['xl/workbook.xml']).toContain('name="Tornado 2"');
  expect(back['xl/workbook.xml']).toContain('name="Spider"');
});

test('the charts on the Sensitivity tab, below the Spider table; chosen and remembered', async ({ page }) => {
  await setUpUPV(page);
  await page.selectOption('#cfgSensCharts', 'sheet');
  await page.reload();
  await X.loadFixtureModel(page, UPV);
  await expect(page.locator('#cfgSensCharts')).toHaveValue('sheet');
  const { wb, bytes } = await X.generate(page);
  expect(wb.SheetNames).toEqual(['Inputs', 'Canvas 1', 'Sensitivity']);
  const placed = wb.Sheets.Sensitivity['!charts'];
  expect(placed.map(p => [p.chart.type, p.from, p.to])).toEqual([
    ['bar', { c: 0, r: 27 }, { c: 6, r: 51 }],
    ['line', { c: 7, r: 27 }, { c: 24, r: 51 }],
  ]);
  const { parts, charts } = await chartParts(bytes);
  expect(parts['xl/worksheets/sheet3.xml']).toContain('<drawing r:id="rId1"/></worksheet>');
  expect(parts['xl/worksheets/_rels/sheet3.xml.rels']).toContain('Target="../drawings/drawing1.xml"');
  expect(parts['xl/drawings/drawing1.xml'].match(/<xdr:twoCellAnchor>/g)).toHaveLength(2);
  expect(charts).toHaveLength(2);
  expect(Object.keys(parts).some(k => k.startsWith('xl/chartsheets/'))).toBe(false);
});

test('names in the charts are text', async ({ page }, testInfo) => {
  const model = readFixture('models', UPV);
  model.system.canvases[0].nodes.forEach(n => { if(/^Volume/.test(n.text)) n.text = '<img src=x>&"\n5'; });
  const file = testInfo.outputPath('hostile.json');
  fs.writeFileSync(file, JSON.stringify(model));
  await X.loadModelFile(page, file);
  await X.setInputsTab(page, true);
  await turnOn(page);
  await page.click('#btnSensAddAllVars');
  await addOutput(page, 'Revenue — Canvas 1');
  const { charts } = await chartParts((await X.generate(page)).bytes);
  expect(charts.join('')).toContain('&lt;img src=x&gt;&amp;&quot;');
  expect(charts.join('')).not.toContain('<img');
});

// ---------- Several analyses (step 19 B3) ----------
const analysisNames = (page) => page.locator('#sensAnalyses .sens-pick');
const analysisLine = (page, name) => page.locator('#sensAnalyses .sens-analysis').filter({ has: page.locator('.sens-pick', { hasText: name }) });
async function rename(page, name){ await page.fill('#cfgSensName', name); await page.locator('#cfgSensName').dispatchEvent('change'); }
// The first analysis (Unit Price and Volume by %, Revenue), and a second, "Volume only",
// moving Volume by an amount (−2 / +1) in 2 steps: Volume is moved by both.
async function setUpTwo(page){
  await setUpUPV(page);
  await page.click('#btnSensAdd');
  await expect(page.locator('#cfgSensName')).toHaveValue('Sensitivity 2');
  await expect(page.locator('#cfgSensEnabled')).toBeChecked();
  await rename(page, 'Volume only');
  await addInput(page, 'Volume — Canvas 1');
  await addOutput(page, 'Revenue — Canvas 1');
  await setChange(page, 'Volume', 'amount', -2, 1);
  await page.fill('#cfgSensSteps', '2'); await page.locator('#cfgSensSteps').dispatchEvent('change');
  await expect(page.locator('#sensStatus')).toBeEmpty();
}

test('the analyses: + Add, rename, ↑ ↓, ×, at most 10, remembered', async ({ page, pageErrors }) => {
  await X.loadFixtureModel(page, UPV);
  await expect(analysisNames(page)).toHaveText(['Sensitivity']); // one at first, off
  await expect(analysisLine(page, 'Sensitivity').locator('.sens-state')).toHaveText('off');
  await X.setInputsTab(page, true);
  await page.click('#btnSensAdd');
  await expect(analysisNames(page)).toHaveText(['Sensitivity', 'Sensitivity 2']);
  await expect(analysisLine(page, 'Sensitivity 2')).toHaveClass(/picked/); // the new one is edited
  await expect(page.locator('#sensVars .sens-line')).toHaveCount(0);
  await addInput(page, 'Volume — Canvas 1');
  await rename(page, '  Margin\tcase  ');
  await expect(analysisNames(page)).toHaveText(['Sensitivity', 'Margin case']);
  await rename(page, '');
  await expect(page.locator('#cfgSensName')).toHaveValue('Sensitivity 2'); // none: the default name
  await rename(page, 'Margin');
  // Picking one edits it: the first has no inputs.
  await analysisNames(page).first().click();
  await expect(page.locator('#cfgSensName')).toHaveValue('Sensitivity');
  await expect(page.locator('#sensVars .sens-line')).toHaveCount(0);
  // ↑ ↓: the edited one follows its line.
  await analysisLine(page, 'Margin').locator('.sens-up').click();
  await expect(analysisNames(page)).toHaveText(['Margin', 'Sensitivity']);
  await expect(page.locator('#cfgSensName')).toHaveValue('Sensitivity');
  await expect(analysisLine(page, 'Margin').locator('.sens-up')).toBeDisabled();
  await expect(analysisLine(page, 'Sensitivity').locator('.sens-down')).toBeDisabled();
  // At most 10.
  for(let n = 3; n <= 10; n++) await page.click('#btnSensAdd');
  await expect(analysisNames(page)).toHaveCount(10);
  await expect(page.locator('#btnSensAdd')).toBeDisabled();
  // × : an empty analysis goes at once; one with settings asks first.
  await analysisLine(page, 'Sensitivity 10').locator('.sens-remove').click();
  await expect(analysisNames(page)).toHaveCount(9);
  await expect(page.locator('#btnSensAdd')).toBeEnabled();
  await analysisLine(page, 'Margin').locator('.sens-remove').click();
  await expect(page.locator('#confirmModal')).toBeVisible();
  await page.click('#confirmCancel');
  await expect(analysisNames(page)).toHaveCount(9);
  for(let n = 3; n <= 9; n++) await analysisLine(page, 'Sensitivity ' + n).locator('.sens-remove').click();
  await expect(analysisNames(page)).toHaveText(['Margin', 'Sensitivity']);
  // Remembered for this model, in order, with their settings.
  await page.reload();
  await X.loadFixtureModel(page, UPV);
  await expect(analysisNames(page)).toHaveText(['Margin', 'Sensitivity']);
  await expect(page.locator('#cfgSensName')).toHaveValue('Margin');
  await expect(page.locator('#sensVars .sens-name')).toHaveText(['1. Volume']);
  // All removed: no editor, and + Add brings one back.
  await analysisLine(page, 'Sensitivity').locator('.sens-remove').click();
  await analysisLine(page, 'Margin').locator('.sens-remove').click();
  await page.click('#confirmOk');
  await expect(analysisNames(page)).toHaveCount(0);
  await expect(page.locator('#sensEditor')).toBeHidden();
  const { wb } = await X.generate(page);
  expect(wb.SheetNames).toEqual(['Inputs', 'Canvas 1']);
  await page.click('#btnSensAdd');
  await expect(page.locator('#sensEditor')).toBeVisible();
  await expect(page.locator('#cfgSensName')).toHaveValue('Sensitivity');
  expect(pageErrors).toEqual([]);
});

test('two analyses sharing an input: a tab each, one base row, their parts added in its gathering rows', async ({ page }) => {
  await setUpTwo(page);
  const { wb, bytes } = await X.generate(page);
  expect(wb.SheetNames).toEqual(['Inputs', 'Canvas 1', 'Sensitivity', 'Tornado', 'Spider', 'Volume only', 'Tornado 2', 'Spider 2']);
  const inp = wb.Sheets.Inputs;
  const [price] = X.findRow(inp, 'Unit Price after sensitivity');
  const [vol] = X.findRow(inp, 'Volume after sensitivity');
  expect(X.findRow(inp, 'Unit Price')).toEqual([price - 3]); // one base row each, however many move it
  expect(X.findRow(inp, 'Volume')).toEqual([vol - 3]);
  expect(X.findRow(inp, '% change (Sensitivity)')).toEqual([price - 2, vol - 2]);
  expect(X.formulaOf(inp['E' + price])).toBe('(E' + (price - 3) + ')*(1+E' + (price - 2) + ')+E' + (price - 1));
  expect(X.formulaOf(inp['E' + (price - 2)])).toBe("'Sensitivity'!$I$16");
  expect(X.formulaOf(inp['E' + vol])).toBe('(E' + (vol - 3) + ')*(1+E' + (vol - 2) + ')+E' + (vol - 1));
  expect(X.formulaOf(inp['E' + (vol - 2)])).toBe("'Sensitivity'!$I$17+'Volume only'!$I$16");
  expect(X.formulaOf(inp['E' + (vol - 1)])).toBe("'Sensitivity'!$J$17+'Volume only'!$J$16");
  // Each tab has its own controls and its own Data Table over its own C6 and C7.
  const parts = await X.unzip(bytes);
  expect(parts['xl/worksheets/sheet3.xml']).toContain('<f t="dataTable" ref="N16:X17" dt2D="1" dtr="1" r1="C7" r2="C6"/>');
  const second = wb.Sheets['Volume only'];
  expect(second.A1.v).toBe('Volume only');
  expect(second.C6.v).toBe(0);
  expect(X.formulaOf(second.H16)).toBe('IF($C$6=$A16,IF($C$7<0,$E16*(-$C$7)/2,$F16*$C$7/2),0)');
  const secondXml = Object.entries(parts).find(([k, v]) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k) && v.includes('ref="N16:R16"'));
  expect(secondXml[1]).toContain('<f t="dataTable" ref="N16:R16" dt2D="1" dtr="1" r1="C7" r2="C6"/>');
  // Its charts read its own tab.
  const charts = Object.keys(parts).filter(k => /^xl\/charts\/chart\d+\.xml$/.test(k)).map(k => parts[k]);
  expect(charts).toHaveLength(4);
  expect(charts.filter(c => c.includes("'Volume only'!$C$9"))).toHaveLength(1);
  expect(charts.filter(c => c.includes("'Volume only'!$N$22:$R$22"))).toHaveLength(1);

  // fmIDE's numbers in both, each table moving only its own input.
  const system = readFixture('models', UPV).system;
  const pr = nodeByName(system, 'Canvas 1', 'Unit Price'), vo = nodeByName(system, 'Canvas 1', 'Volume'), rev = nodeByName(system, 'Canvas 1', 'Revenue');
  const out = topValue(rev.canvasId, rev.nodeId, 0);
  const want1 = expectedTable(system, [Object.assign({ by: 'percent', low: -10, high: 10 }, pr), Object.assign({ by: 'percent', low: -10, high: 10 }, vo)], 5, out);
  const want2 = expectedTable(system, [Object.assign({ by: 'amount', low: -2, high: 1 }, vo)], 2, out);
  expectTable(writtenTable(wb.Sheets.Sensitivity, 5, 2).table, want1);
  expectTable(writtenTable(second, 2, 1).table, want2);
  expectTable(want2, [[30, 40, 50, 55, 60]]);
});

test('LibreOffice works out both Data Tables, each moving only its own input', async ({ page }, testInfo) => {
  requireSoffice(test);
  testInfo.setTimeout(240_000);
  await setUpTwo(page);
  const { wb, bytes } = await X.generate(page);
  let book = await recalculated(bytes);
  const row = (ws, r, from, n) => Array.from({ length: n }, (_, j) => valueOf(ws.getCell(r, from + j)));
  let first = book.getWorksheet('Sensitivity'), second = book.getWorksheet('Volume only');
  expectTable([row(first, 16, 14, 11), row(first, 17, 14, 11)], [
    [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55],
    [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55],
  ]);
  expectTable([row(second, 16, 14, 5)], [[30, 40, 50, 55, 60]]);
  // The model's own numbers, with nothing moved.
  expect(valueOf(book.getWorksheet('Canvas 1').getCell('E6'))).toBe(50);
  expect(valueOf(first.getCell('C8'))).toBe(50);
  expect(valueOf(second.getCell('C8'))).toBe(50);
  expect(valueOf(second.getCell('D6'))).toBe('OK - the model shows its own numbers');

  // The second tab's input cells set by hand (Volume at High, +1): the model shows it, and the
  // first tab's table works out around it — (base) × (1 + Σ % parts) + Σ amount parts.
  wb.Sheets['Volume only'].C6.v = 1;
  wb.Sheets['Volume only'].C7.v = 2;
  book = await recalculated(await X.writeWithApp(page, wb));
  first = book.getWorksheet('Sensitivity'); second = book.getWorksheet('Volume only');
  expect(valueOf(book.getWorksheet('Canvas 1').getCell('E6'))).toBe(60);
  expect(valueOf(second.getCell('D6'))).toMatch(/^Set C6 back to 0/);
  expectTable([row(first, 16, 14, 11), row(first, 17, 14, 11)], [
    [54, 55.2, 56.4, 57.6, 58.8, 60, 61.2, 62.4, 63.6, 64.8, 66], // Unit Price × Volume 6
    [55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65], // (5 × (1 + x%) + 1) × 10: the % on the base, the amount after
  ]);
});
