// 103. Readable workbooks (ExcelExporter, the library content programme, 13 December 2026):
// frozen panes, a row's own format laid over its role, negatives in brackets, the label
// column's width and "Shade: values only". Each checked in the real .xlsx the app writes.
const fs = require('fs');
const { test, expect, fixture } = require('./helpers/apps');
const X = require('./helpers/excel');

async function open(page){
  await X.openExporter(page);
  await X.loadFixtureModel(page, 'revenue-bs-corkscrew.json');
  await X.setSections(page, false);
}
function treeRow(page, label){
  return page.locator('#rowGroupsTree .tree-row').filter({ has: page.locator('.tree-row-label', { hasText: new RegExp('^' + label + '$') }) });
}
async function pickColour(locator, value){
  await locator.evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, value);
}
// The label, UOM and period cells of `label` on `sheet`, read back from the real file.
async function cellsOf(page, sheet, label){
  const { wb, bytes } = await X.generate(page);
  const book = await X.readBack(bytes);
  const ws = wb.Sheets[sheet], p1 = X.periodOneCol(ws);
  const [r] = X.findRow(ws, label);
  expect(r, `"${label}" on ${sheet}`).toBeTruthy();
  const sheetOut = book.getWorksheet(sheet);
  const periods = [];
  for(let c = p1; ws[X.numToCol(c) + 3]; c++) periods.push(sheetOut.getCell(X.numToCol(c) + r));
  return { label: sheetOut.getCell('A' + r), uom: sheetOut.getCell('B' + r), periods, wb, bytes, book };
}
const fillOf = (c) => (c.fill && c.fill.type === 'pattern' && c.fill.fgColor) ? c.fill.fgColor.argb : null;
async function exportMapping(page){
  const [download] = await Promise.all([page.waitForEvent('download'), X.menuCommand(page, 'btnExportMapping')]);
  return JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
}
async function importMapping(page, testInfo, m){
  const file = testInfo.outputPath('mapping.json');
  fs.writeFileSync(file, JSON.stringify(m));
  await page.setInputFiles('#mappingFileInput', file);
  await expect(page.locator('#genStatus .status')).toHaveText('Mapping imported.');
}

test('frozen panes: on by default on every model tab, off from Settings, kept in the layout', async ({ page }) => {
  await open(page);
  let { wb, bytes } = await X.generate(page);
  let parts = await X.unzip(bytes);
  const sheets = Object.keys(parts).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
  expect(sheets.length).toBe(wb.SheetNames.length);
  for(const n of sheets){
    // Rows 1–3 (title, headings, Period #) and columns A–D (label, UOM, C, the spacer) stay.
    expect(parts[n], n).toContain('<pane xSplit="4" ySplit="3" topLeftCell="E4" activePane="bottomRight" state="frozen"/>');
  }
  expect((await exportMapping(page)).cfg.freezePanes).toBe(true);
  await X.openSettings(page);
  await expect(page.locator('#cfgFreezePanes')).toBeChecked();
  await page.uncheck('#cfgFreezePanes');
  ({ bytes } = await X.generate(page));
  parts = await X.unzip(bytes);
  for(const n of sheets) expect(parts[n], n).not.toContain('<pane');
  const m = await exportMapping(page);
  expect(m.version).toBe(13); // 13 since the column headings choice (22 December 2026)
  expect(m.cfg.freezePanes).toBe(false);
});

test('negatives in brackets: off by default; on, fmIDE\'s formats and the fallback take the accounting form, a row\'s own code is kept', async ({ page }) => {
  await open(page);
  let { periods } = await cellsOf(page, 'BS', 'Revenue');
  for(const c of periods) expect(c.numFmt).toBe('#,##0');
  await X.openSettings(page);
  await expect(page.locator('#cfgNegBrackets')).not.toBeChecked();
  await page.check('#cfgNegBrackets');
  ({ periods } = await cellsOf(page, 'BS', 'Revenue'));
  for(const c of periods) expect(c.numFmt, c.address).toBe('#,##0_);(#,##0)');
  // A row's own Excel code is written as typed.
  await page.click('#viewByTree');
  await treeRow(page, 'Revenue').locator('.tree-fmt-btn').click();
  const box = treeRow(page, 'Revenue').locator('.tree-style-editor .fmt-excelcode');
  await box.fill('0.0"x"');
  await box.dispatchEvent('change');
  ({ periods } = await cellsOf(page, 'BS', 'Revenue'));
  for(const c of periods) expect(c.numFmt, c.address).toBe('0.0"x"');
  expect((await exportMapping(page)).cfg.negativesInBrackets).toBe(true);
});

test('the label column fits the longest label: at least 28, at most 60 characters', async ({ page }, testInfo) => {
  await open(page);
  let { wb } = await X.generate(page);
  for(const name of wb.SheetNames.filter(n => wb.Sheets[n]['!cols'])) expect(wb.Sheets[name]['!cols'][0].wch, name).toBe(28);
  const m = await exportMapping(page);
  const long = 'Repayment paid (cash flow: financing) — a longer line name';
  m.rows.find(r => r.label === 'Revenue').label = long;
  m.rows.find(r => r.label === 'Cash').label = 'x'.repeat(200);
  await importMapping(page, testInfo, m);
  ({ wb } = await X.generate(page));
  expect(wb.Sheets.BS['!cols'][0].wch).toBe(60); // the 200-character name: at most 60
  const m2 = await exportMapping(page);
  m2.rows.find(r => r.label === 'x'.repeat(200)).label = 'Cash';
  await importMapping(page, testInfo, m2);
  ({ wb } = await X.generate(page));
  expect(wb.Sheets.BS['!cols'][0].wch).toBe(long.length + 1);
});

test('Shade: values only by default — an input row\'s numbers shaded, its label and UOM plain; Whole row as before', async ({ page }, testInfo) => {
  await open(page);
  let { label, uom, periods } = await cellsOf(page, 'BS', 'Cash');
  for(const c of periods) expect(fillOf(c), `${c.address} fill`).toBe('FFEFF6FF'); // the Inputs role
  for(const c of [label, uom]){
    expect(fillOf(c), `${c.address} fill`).toBe(null);
    expect(Object.keys(c.border || {}).length, `${c.address} border`).toBe(0);
    expect(c.font && c.font.color, `${c.address} colour`).toBeFalsy();
  }
  await X.openSettings(page, 'style');
  await expect(page.locator('#cfgExcelShade')).toHaveValue('values');
  await page.selectOption('#cfgExcelShade', 'row');
  ({ label, uom, periods } = await cellsOf(page, 'BS', 'Cash'));
  for(const c of periods.concat([label, uom])) expect(fillOf(c), `${c.address} fill`).toBe('FFEFF6FF');
  // Kept with the Excel style: Export writes version 2 with the choice.
  await X.openSettings(page, 'style');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#btnExportStyle')]);
  const style = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  expect(style).toMatchObject({ kind: 'fmIDE-excel-style', version: 2, shade: 'row' });
  // A version 1 style (before the choice) shaded whole rows, so it still does.
  await page.selectOption('#cfgExcelShade', 'values');
  const old = testInfo.outputPath('style-v1.json');
  fs.writeFileSync(old, JSON.stringify({ kind: 'fmIDE-excel-style', version: 1, roles: style.roles }));
  await page.setInputFiles('#excelStyleFileInput', old);
  await expect(page.locator('#excelStyleStatus .status')).toHaveText('Excel style imported.');
  await expect(page.locator('#cfgExcelShade')).toHaveValue('row');
  // Reset to Defaults: values only again.
  await page.click('#btnResetStyle');
  await page.click('#confirmOk');
  await expect(page.locator('#cfgExcelShade')).toHaveValue('values');
});

test('a row\'s own format adds to its role: bold and a top rule keep an input\'s fill and border', async ({ page }) => {
  await open(page);
  await page.click('#viewByTree');
  const row = treeRow(page, 'Cash');
  await row.locator('.tree-fmt-btn').click();
  const ed = row.locator('.tree-style-editor');
  for(const k of ['fill', 'font', 'bold', 'border']) await expect(ed.locator('.fmt-' + k + '-role')).toBeChecked();
  await ed.locator('.fmt-bold').check();
  await expect(ed.locator('.fmt-bold-role')).not.toBeChecked();
  await pickColour(ed.locator('.fmt-bordercolor'), '#111111');
  await ed.locator('.fmt-border-top').check();
  const { label, periods } = await cellsOf(page, 'BS', 'Cash');
  for(const c of periods){
    expect(fillOf(c), `${c.address} fill`).toBe('FFEFF6FF');            // the role's fill kept
    expect(c.font.color && c.font.color.argb, `${c.address} colour`).toBe('FF1E3A8A'); // and colour
    expect(c.font.bold, `${c.address} bold`).toBe(true);                  // the row's bold added
    expect(c.border.top.color.argb, `${c.address} top`).toBe('FF111111');  // its top rule over the role's
    expect(c.border.left.color.argb, `${c.address} left`).toBe('FF93C5FD'); // the role's other sides kept
  }
  expect(label.font.bold, 'the label is bold too').toBe(true);
  expect(fillOf(label), 'the label stays plain').toBe(null);
  const m = await exportMapping(page);
  expect(m.rows.find(r => r.label === 'Cash').style).toEqual({ layer: true, font: { weight: '700' }, border: { color: '#111111', style: 'solid', sides: ['top'] } });
  // Role's border unticked: only the row's own sides.
  await ed.locator('.fmt-border-role').uncheck();
  const after = await cellsOf(page, 'BS', 'Cash');
  for(const c of after.periods){
    expect(c.border.top.color.argb).toBe('FF111111');
    expect(c.border.left || c.border.right || c.border.bottom, `${c.address} other sides`).toBeFalsy();
  }
  // Every part back to the role: no format of its own.
  await ed.locator('.fmt-border-role').check();
  await ed.locator('.fmt-border-top').uncheck();
  await ed.locator('.fmt-bold-role').check();
  await expect(row.locator('.tree-fmt-btn')).not.toHaveClass(/\bon\b/);
});

test('an older row format (no layer) still replaces the role\'s look, and hostile layered fields are dropped', async ({ page }, testInfo) => {
  await open(page);
  const m = await exportMapping(page);
  m.version = 11;
  m.rows.find(r => r.label === 'Cash').style = { fill: null, font: { color: '#1e293b', weight: '700' }, border: { style: 'none' } };
  m.rows.find(r => r.label === 'Inventory').style = { layer: true, fill: 'red"><img src=x onerror="window.__hacked=1">', font: { color: 'javascript:1', weight: 'heavy' },
    border: { style: 'solid', color: '#12', sides: ['top', '<b>'], only: 'yes' } };
  await importMapping(page, testInfo, m);
  let { periods } = await cellsOf(page, 'BS', 'Cash');
  for(const c of periods){ expect(fillOf(c)).toBe(null); expect(c.font.bold).toBe(true); }
  ({ periods } = await cellsOf(page, 'BS', 'Inventory'));
  for(const c of periods){
    expect(fillOf(c), 'an unusable fill is none').toBe(null);
    expect(c.font.color.argb, 'the role\'s colour kept').toBe('FF1E3A8A');
    expect(c.border.top.color.argb, 'the top side over the role\'s, in the usual grey').toBe('FF94A3B8');
    expect(c.border.left.color.argb, 'the role\'s other sides kept (only must be true)').toBe('FF93C5FD');
  }
  const back = await exportMapping(page);
  expect(back.rows.find(r => r.label === 'Inventory').style).toEqual({ layer: true, fill: null, border: { color: '#94a3b8', style: 'solid', sides: ['top'] } });
  expect(await page.evaluate(() => window.__hacked)).toBeUndefined();
});

test('the period headings are right-aligned over their numbers, on model tabs and the Inputs tab', async ({ page }) => {
  await open(page);
  await X.setInputsTab(page, true);
  const { wb, bytes } = await X.generate(page);
  const book = await X.readBack(bytes);
  const tabs = wb.SheetNames.filter(n => X.text(wb.Sheets[n], 'A3') === 'Period #');
  expect(tabs).toContain('Inputs');
  expect(tabs.length).toBeGreaterThan(1);
  for(const name of tabs){
    const ws = wb.Sheets[name], out = book.getWorksheet(name), p1 = X.periodOneCol(ws);
    let n = 0;
    for(let c = p1; ws[X.numToCol(c) + 3]; c++, n++){
      const head = out.getCell(X.numToCol(c) + 2), num = out.getCell(X.numToCol(c) + 3);
      expect(typeof head.value, name + ' ' + head.address).toBe('string');
      expect((head.alignment || {}).horizontal, name + ' ' + head.address).toBe('right');
      expect((num.alignment || {}).horizontal, name + ' ' + num.address).toBe('right');
    }
    expect(n, name).toBeGreaterThan(0);
  }
});
