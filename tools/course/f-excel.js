// Section F of the video course (tools/course.js): ExcelExporter — from model to workbook (the
// manual's Part 5), then importing an Excel model (Part 7). Most episodes open fmIDE with a small
// Profit model, open ExcelExporter from it, work there and end on the real workbook; the import
// episodes open ExcelExporter on its own with the manual's sample workbooks
// (tests/fixtures/excel-import/).
'use strict';

const ZOOM = 1.25;
const W = 150, H = 64;
const rect = (id, x, y, text, extra) => Object.assign({ id, type: 'value', x, y, w: W, h: H, text }, extra || {});
const op = (id, x, y, text) => ({ id, type: 'operator', x, y, text });
const edge = (id, from, to) => ({ id, from, to });
const YEARS = ['2027', '2028', '2029', '2030', '2031'];

// Profit = Price × Quantity − Costs, over five years.
const PROFIT = { name: 'Profit model', periods: YEARS, canvas: 'P&L',
  nodes: [rect('p', 20, 10, 'Price\n10\n$'), rect('q', 20, 100, 'Quantity\n5', { periodValues: [5, 6, 7, 8, 9] }), op('m', 210, 55, '×'), rect('r', 270, 40, 'Revenue'),
    rect('c', 270, 160, 'Costs\n30\n$'), op('s', 460, 105, '−'), rect('pr', 520, 90, 'Profit')],
  edges: [edge('e1', 'p', 'm'), edge('e2', 'q', 'm'), edge('e3', 'm', 'r'), edge('e4', 'r', 's'), edge('e5', 'c', 's'), edge('e6', 's', 'pr')] };
const profitDoc = (name) => Object.assign({}, PROFIT, { name: (name || 'Profit model') + '.fmide' });

const X = (h) => h.pages.excel;
const ex = (h, sel) => X(h).locator(sel).first();
const clickX = (h, sel) => h.click(ex(h, sel), X(h));
const spotX = async (h, sel, ms = 1200) => { const l = X(h).locator(sel).filter({ visible: true }).first(); if(await l.count()){ await h.spot(l, X(h)); await h.glide(l, X(h)); } await h.wait(ms, X(h)); };
// fmIDE's File → Open ExcelExporter, as the first scene of most episodes.
const openScene = (text) => ({ id: 'open', seconds: 5, captions: [{ at: 0, text: text || 'File → Open ExcelExporter: the model arrives.' }],
  act: async (h) => { await h.openWindow('openExcelExporter', 'excel'); await X(h).locator('#afterLoad').waitFor(); await h.wait(800, X(h)); } });
const genScene = (row, text) => ({ id: 'generate', on: 'excel', seconds: 5, captions: [{ at: 0, text: text || '⬇ Generate .xlsx.' }],
  act: async (h) => { await h.generate(row); } });
const sheet = (title, cell) => ({ id: 'sheet', seconds: 6, card: { kind: 'sheet', title, cell } });
const closeModalX = async (h) => { for(let i = 0; i < 3; i++){ await X(h).keyboard.press('Escape'); await h.wait(150, X(h)); } };

const EPISODES = [
  { id: 'F01', title: 'Your first workbook', lessons: ['5.1'], zoom: ZOOM, document: profitDoc(),
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['A model you can see,', 'a workbook you can audit.'], bits: ['.xlsx', '=E4*E5', 'fx'] },
    scenes: [
      { id: 'model', seconds: 7, captions: [{ at: 0, text: 'A model in fmIDE: Profit over five years.' }],
        act: async (h) => { await h.spot(await h.node('Profit')); await h.wait(2500); } },
      openScene(),
      { id: 'look', on: 'excel', seconds: 10, captions: [{ at: 0, text: 'Its tabs on the left, its rows on the right.' }],
        act: async (h) => { await spotX(h, '#tabsPanel', 1500); await spotX(h, '#rowsPanel', 1500); } },
      { id: 'settings', on: 'excel', seconds: 10, captions: [{ at: 0, text: '⚙ Settings: first year, frequency, file name.' }],
        act: async (h) => { await clickX(h, '#btnSettings'); await h.wait(500, X(h)); await spotX(h, '#cfgStartLabel', 1200); await spotX(h, '#cfgFrequency', 1000); await clickX(h, '#settingsDone'); } },
      genScene('Profit'),
      sheet('Every cell a real formula.', 'Profit'),
      { id: 'same', seconds: 5, card: { kind: 'statement', lines: ['The same numbers', 'as fmIDE.'], bits: ['='] } },
    ],
    learned: ['Open ExcelExporter: no saving first', 'Settings: years and file name', 'Real formulas, the same numbers'] },

  { id: 'F02', title: 'Finding your way in ExcelExporter', lessons: ['5.2'], zoom: ZOOM, document: profitDoc(),
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['One page.', 'Short on words.'], bits: ['File', 'Layout', '⚙', '❓'] },
    scenes: [
      openScene(),
      { id: 'menus', on: 'excel', seconds: 12, captions: [{ at: 0, text: 'File: models, samples, import, Save for fmIDE.' }],
        act: async (h) => { await clickX(h, '#menuFile'); await h.wait(2500, X(h)); await X(h).keyboard.press('Escape'); await h.wait(300, X(h)); } },
      { id: 'layout', on: 'excel', seconds: 11, captions: [{ at: 0, text: 'Layout: Excel style, fmGraph boards, layouts.' }],
        act: async (h) => { await clickX(h, '#menuLayout'); await h.wait(2500, X(h)); await X(h).keyboard.press('Escape'); await h.wait(300, X(h)); } },
      { id: 'help', on: 'excel', seconds: 11, captions: [{ at: 0, text: '❓ Help, and a ? on every panel.' }],
        act: async (h) => { await clickX(h, '#btnHelp'); await h.wait(2200, X(h)); await X(h).keyboard.press('Escape'); await spotX(h, '#tabsPanel .panel-help', 1000); } },
      { id: 'back', on: 'excel', seconds: 6, captions: [{ at: 0, text: '← Back to fmIDE, any time.' }], act: async (h) => { await spotX(h, '#btnBackToFmide', 1500); } },
      { id: 'phone', seconds: 5, card: { kind: 'statement', lines: ['On a phone:', 'one screen, one button.'], bits: ['📱'] } },
    ],
    learned: ['File and Layout menus', 'Help and a ? on each panel', 'Back to fmIDE in one click'] },

  { id: 'F03', title: 'Tabs, rows and the Tree', lessons: ['5.3'], zoom: ZOOM, document: profitDoc(),
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Your workbook,', 'laid out your way.'], bits: ['P&L', 'Results', '↑', '↓'] },
    scenes: [
      openScene(),
      { id: 'tab', on: 'excel', seconds: 10, captions: [{ at: 0, text: 'Rename a tab: type over its name.' }],
        act: async (h) => { const i = ex(h, '#tabsBody input'); await h.P.fill(X(h), i, 'Profit and loss'); await X(h).keyboard.press('Tab'); await h.wait(1000, X(h)); } },
      { id: 'tree', on: 'excel', seconds: 11, captions: [{ at: 0, text: 'The Tree: every row, in its Excel order.' }],
        act: async (h) => { await spotX(h, '#rowGroupsTree', 1500); await clickX(h, '#viewByCanvas'); await h.wait(1200, X(h)); await clickX(h, '#viewByTree'); await h.wait(800, X(h)); } },
      { id: 'label', on: 'excel', seconds: 10, captions: [{ at: 0, text: '+ Label Row: a heading between rows.' }],
        act: async (h) => { await clickX(h, '#btnAddCustomRow'); await h.wait(1800, X(h)); } },
      { id: 'menu', on: 'excel', seconds: 9, captions: [{ at: 0, text: 'Right-click rows: move, indent, format…' }],
        act: async (h) => {
          const row = X(h).locator('#rowGroupsTree *', { hasText: /^Revenue$/ }).last();
          if(await row.count()){ await h.glide(row, X(h)); await row.click({ button: 'right' }); await h.wait(2200, X(h)); await X(h).keyboard.press('Escape'); }
        } },
      genScene('Profit'),
    ],
    learned: ['Rename and reorder tabs', 'The Tree shows Excel’s order', 'Label rows and a row menu'] },

  { id: 'F04', title: 'Where Excel would differ', lessons: ['5.4'], zoom: ZOOM,
    document: { name: 'Broken.fmide', periods: ['2027'], canvas: 'Model',
      nodes: [rect('r', 20, 20, 'Revenue\n100'), rect('c', 20, 150, 'Cost\n60'), op('m', 230, 85, '−'), rect('p', 380, 70, 'Profit')],
      edges: [edge('e1', 'r', 'm'), edge('e2', 'c', 'm'), edge('e3', 'm', 'p')] },
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['A broken model?', 'You hear before Excel does.'], bits: ['?', '⚠', '#N/A'] },
    scenes: [
      { id: 'break', seconds: 11, captions: [{ at: 0, text: 'Two arrows into Profit: it can’t be worked out.' }],
        act: async (h) => { await h.arrow('Cost', 'Profit'); await h.page.keyboard.press('Escape'); await h.keys('F9'); await h.spot(await h.node('Profit')); await h.wait(1500); } },
      openScene('Open ExcelExporter…'),
      { id: 'panel', on: 'excel', seconds: 14, captions: [{ at: 0, text: '…it lists where the workbook would differ.' }],
        act: async (h) => { await spotX(h, '#differencesPanel', 3000); } },
      { id: 'fix', seconds: 10, captions: [{ at: 0, text: 'Fix it in fmIDE, send it again: all clear.' }],
        act: async (h) => {
          await h.page.bringToFront();
          await h.fm(() => { const e = fm.edges().find(x => { const n = fm.nodes(); const from = n.find(y => y.id === x.from); const to = n.find(y => y.id === x.to); return from && to && /^Cost/.test(from.text) && /^Profit/.test(to.text); }); if(e) fm.deleteEdge('#' + e.from, '#' + e.to); fm.evaluate(); });
          await h.spot(await h.node('Profit'));
          await h.wait(1500);
        } },
      { id: 'kinds', seconds: 7, card: { kind: 'points', title: 'Flagged before you download', lines: ['Boxes fmIDE can’t work out', 'Function calls missing an input', 'Formulas too long for Excel'] } },
    ],
    learned: ['ExcelExporter checks first', 'It lists every difference', 'Fix in fmIDE, send again'] },

  { id: 'F05', title: 'Functions and if, round, choose in Excel', lessons: ['5.5'], zoom: ZOOM,
    document: { name: 'Functions.fmide', periods: YEARS, canvas: 'Model', nodes: [rect('r', 20, 20, 'Revenue\n300', { periodValues: [300, 320, 340, 360, 380] }), rect('c', 20, 150, 'Cost\n200'), rect('m', 440, 80, 'Margin %')] },
    setup: async (h) => {
      await h.fm(() => {
        fm.saveFunction({ text: 'Margin(Revenue, Cost) = ROUND((Revenue - Cost) / Revenue, 2)' });
        const f = fm.insertFunction({ function: 'Margin', x: 230, y: 60 });
        const id = Array.isArray(f) ? f[0] : f;
        fm.connect('Revenue', '#' + id, '', 'Revenue'); fm.connect('Cost', '#' + id, '', 'Cost'); fm.connect('#' + id, 'Margin %');
        fm.evaluate();
      });
    },
    hook: { lines: ['Your own function?', 'Written out in full.'], bits: ['ƒ', 'ROUND(', 'IF(', 'CHOOSE('] },
    scenes: [
      { id: 'model', seconds: 13, captions: [{ at: 0, text: 'A function box, Margin, on the canvas.' }],
        act: async (h) => { await h.spot(h.page.locator('#canvas .node.functionNode').first()); await h.wait(2500); } },
      openScene(),
      genScene('Margin %'),
      sheet('The function, written out in the cell.', 'Margin %'),
      { id: 'tab', seconds: 7, card: { kind: 'points', title: 'In the workbook', lines: ['A Functions tab lists each version', 'No macros, no LAMBDA', 'if, round, choose: IF, ROUND, CHOOSE'] } },
      { id: 'na', seconds: 6, card: { kind: 'statement', lines: ['An input not wired?', '#N/A, as fmIDE’s “?”.'], bits: [] } },
      { id: 'same', seconds: 5, card: { kind: 'statement', lines: ['Excel’s order', 'of operations.'], bits: ['-2^2 = 4'] } },
    ],
    learned: ['Function calls written out in full', 'A Functions tab lists them', 'if, round, choose as IF, ROUND, CHOOSE'] },

  { id: 'F06', title: 'The Inputs tab', lessons: ['5.6'], zoom: ZOOM, document: profitDoc(),
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Every number you type,', 'on one tab.'], bits: ['Inputs', 'Price', 'Quantity', 'Costs'] },
    scenes: [
      openScene(),
      { id: 'tick', on: 'excel', seconds: 13, captions: [{ at: 0, text: 'Tick: Gather inputs on a separate tab.' }],
        act: async (h) => { await clickX(h, '#cfgInputsEnabled'); await h.wait(1500, X(h)); await spotX(h, '#tabsBody', 1500); } },
      { id: 'group', on: 'excel', seconds: 12, captions: [{ at: 0, text: 'Its name, grouping and order are yours.' }],
        act: async (h) => { await spotX(h, '#cfgInputsName', 900); await spotX(h, '#cfgInputsGroup', 900); await spotX(h, '#cfgInputsOrder', 900); } },
      genScene('Price'),
      sheet('Each input links to the Inputs tab.', 'Price'),
      { id: 'why', seconds: 6, card: { kind: 'points', title: 'Why', lines: ['One place to change assumptions', 'Calculations stay formulas only', 'Scenarios build on it'] } },
    ],
    learned: ['One tick gathers every input', 'Group and order them your way', 'Formulas link to it'] },

  { id: 'F07', title: 'Scenarios and Global Cases', lessons: ['5.6'], zoom: ZOOM, document: profitDoc(),
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Base, low, high?', 'One cell switches the model.'], bits: ['Case 1', 'Case 2', 'C2'] },
    scenes: [
      openScene(),
      { id: 'inputs', on: 'excel', seconds: 10, captions: [{ at: 0, text: 'With the Inputs tab on…' }],
        act: async (h) => { await clickX(h, '#cfgInputsEnabled'); await h.wait(1500, X(h)); } },
      { id: 'scen', on: 'excel', seconds: 14, captions: [{ at: 0, text: '…tick scenarios on a row, set Global cases.' }],
        act: async (h) => {
          await spotX(h, '#cfgInputsScenarios', 1200);
          const cases = ex(h, '#cfgInputsCases');
          if(await cases.count()){ await h.P.fill(X(h), cases, '3'); await X(h).keyboard.press('Tab'); }
          await h.wait(1500, X(h));
        } },
      genScene('Revenue'),
      { id: 'switch', seconds: 7, card: { kind: 'statement', lines: ['Type 2 in the Scenarios tab:', 'the whole model switches.'], bits: ['1', '2', '3'] } },
      { id: 'graph', seconds: 6, card: { kind: 'statement', lines: ['fmGraph’s scenarios', 'become Global Cases too.'], bits: ['📈'] } },
    ],
    learned: ['Scenarios per input row', 'Global Cases switch them all', 'One cell picks the case'] },

  { id: 'F08', title: 'Blocks in the workbook', lessons: ['5.7'], zoom: 1,
    document: { name: 'Company.fmide', periods: ['2027'], canvases: [
      { name: 'Tax', nodes: [rect('tp', 30, 20, 'Profit\n100', { blockRole: 'input' }), rect('tr', 30, 140, 'Tax rate\n0.3'), op('tm', 260, 85, '×'), rect('tt', 380, 70, 'Tax', { blockRole: 'output' })], edges: [edge('t1', 'tp', 'tm'), edge('t2', 'tr', 'tm'), edge('t3', 'tm', 'tt')] },
      { name: 'Company', nodes: [rect('cp', 30, 40, 'Company profit\n1000'), rect('ct', 420, 40, 'Company tax')] }] },
    setup: async (h) => { await h.fm(() => { fm.switchCanvas('Company'); const b = fm.createBlock({ x: 220, y: 30, block: 'Tax' }); const id = Array.isArray(b) ? b[0] : b; fm.connect('Company profit', '#' + id, '', 'Profit'); fm.connect('#' + id, 'Company tax', 'Tax'); fm.evaluate(); }); },
    hook: { lines: ['A block in fmIDE,', 'its own tab in Excel.'], bits: ['instance 1', 'Tax', '⇄'] },
    scenes: [
      { id: 'model', seconds: 10, captions: [{ at: 0, text: 'A Tax block, used on Company.' }],
        act: async (h) => { await h.spot(h.page.locator('#canvas .node.blockInstance').first()); await h.wait(2500); } },
      openScene(),
      { id: 'tabs', on: 'excel', seconds: 14, captions: [{ at: 0, text: 'Its copy gets a tab: Tax (instance 1).' }],
        act: async (h) => { await spotX(h, '#tabsBody', 2000); await spotX(h, '#blockInstanceGroups', 1500); } },
      genScene('Company tax'),
      sheet('The block’s result, linked across tabs.', 'Company tax'),
      { id: 'vintages', seconds: 7, card: { kind: 'points', title: 'Vertical blocks', lines: ['A copy per period, a vintage', 'Each in columns, then added up', 'As in fmIDE, to the cent'] } },
    ],
    learned: ['A block’s copy gets its own tab', 'Results link across tabs', 'Vintages laid out per period'] },

  { id: 'F09', title: 'The Excel look', lessons: ['5.8'], zoom: ZOOM, document: profitDoc(),
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Your firm’s style,', 'on every workbook.'], bits: ['🎨', 'Inputs', '#,##0', 'Bold'] },
    scenes: [
      openScene(),
      { id: 'style', on: 'excel', seconds: 14, captions: [{ at: 0, text: 'Settings → Excel Style: seven roles.' }],
        act: async (h) => { await clickX(h, '#btnSettings'); await clickX(h, '#settingsTabStyle'); await h.wait(500, X(h)); await spotX(h, '#excelStyleTable', 3000); await clickX(h, '#settingsDone'); } },
      { id: 'row', on: 'excel', seconds: 11, captions: [{ at: 0, text: '🎨 on a row: its own format, bold, borders.' }],
        act: async (h) => { const b = X(h).locator('#rowGroupsTree button', { hasText: '🎨' }).last(); if(await b.count()){ await h.click(b, X(h)); await h.wait(2500, X(h)); await closeModalX(h); } } },
      genScene('Profit'),
      { id: 'owners', seconds: 6, card: { kind: 'statement', lines: ['The cells’ look: ExcelExporter.', 'Number formats: fmIDE.'], bits: [] } },
      { id: 'share', seconds: 6, card: { kind: 'points', title: 'Good to know', lines: ['Set once, for every model', 'Export and import your style'] } },
    ],
    learned: ['Seven roles set every cell’s look', 'A row can have its own format', 'Your style, every workbook'] },

  { id: 'F10', title: 'Layouts that are remembered', lessons: ['5.9'], zoom: ZOOM, document: profitDoc(),
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Laid it out once?', 'Never again.'], bits: ['🧩', '📎', 'layout'] },
    scenes: [
      openScene(),
      { id: 'arrange', on: 'excel', seconds: 13, captions: [{ at: 0, text: 'Arrange tabs and rows: it’s remembered.' }],
        act: async (h) => { const i = ex(h, '#tabsBody input'); await h.P.fill(X(h), i, 'Profit and loss'); await X(h).keyboard.press('Tab'); await h.wait(1500, X(h)); } },
      { id: 'again', on: 'excel', seconds: 11, captions: [{ at: 0, text: 'Open the model again: same layout.' }],
        act: async (h) => { await clickX(h, '#menuFile'); await spotX(h, '#btnFromFmide', 1500); await X(h).keyboard.press('Escape'); } },
      { id: 'attach', on: 'excel', seconds: 11, captions: [{ at: 0, text: '📎 Attach it to a template: it travels.' }],
        act: async (h) => { await clickX(h, '#menuLayout'); await spotX(h, '#btnAttachLayout', 1500); await X(h).keyboard.press('Escape'); } },
      { id: 'file', seconds: 7, card: { kind: 'points', title: 'Good to know', lines: ['Kept in the fmIDE document', 'Export and import a layout file', 'Module layouts follow a template'] } },
    ],
    learned: ['Layouts are remembered', 'Attach them to templates', 'They travel in the document'] },

  { id: 'F11', title: 'Tornado and Spider in Excel', lessons: ['5.10'], zoom: ZOOM, document: profitDoc(),
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Which input matters most?', 'A live Tornado, in Excel.'], bits: ['🌪', '±10%', 'Spider'] },
    scenes: [
      openScene(),
      { id: 'on', on: 'excel', seconds: 9, captions: [{ at: 0, text: 'Inputs tab on; the Sensitivity panel opens.' }],
        act: async (h) => { await clickX(h, '#cfgInputsEnabled'); await spotX(h, '#sensitivityPanel', 1500); } },
      { id: 'setup', on: 'excel', seconds: 15, captions: [{ at: 0, text: 'Tick Tornado and Spider, pick Profit, Add all.' }],
        act: async (h) => {
          const a = X(h).locator('#sensAnalyses button, #sensAnalyses li').filter({ visible: true }).first(); if(await a.count()) await h.click(a, X(h));
          const en = ex(h, '#cfgSensEnabled'); if(await en.count()) await h.click(en, X(h));
          const pick = ex(h, '#sensOutputPick'); if(await pick.count()){ await h.spot(pick, X(h)); const v = await pick.evaluate((sel) => { const o = [...sel.options].find(o => /Profit/.test(o.textContent)); return o ? o.value : null; }); if(v !== null) await pick.selectOption(v, { timeout: 3000 }).catch(() => {}); }
          await h.wait(600, X(h));
          const all = ex(h, '#btnSensAddAllVars'); if(await all.count()) await h.click(all, X(h));
          await h.wait(1200, X(h));
        } },
      genScene('Profit'),
      { id: 'live', seconds: 7, card: { kind: 'statement', lines: ['A live table and chart:', 'change an input, they move.'], bits: ['🌪'] } },
      { id: 'many', seconds: 6, card: { kind: 'points', title: 'Good to know', lines: ['Several analyses, each its tab', '% or amount, your Low and High'] } },
    ],
    learned: ['Sensitivity needs the Inputs tab', 'Tornado and Spider, live in Excel', 'As many analyses as you like'] },

  { id: 'F12', title: 'fmGraph boards in Excel', lessons: ['5.11'], zoom: ZOOM, document: profitDoc(),
    setup: async (h) => { await h.fm(() => { fm.evaluate(); fm.showcaseChooseForMe(); }); },
    hook: { lines: ['Sliders and charts,', 'inside the workbook.'], bits: ['📈', 'Dashboard', '▭▭▭'] },
    scenes: [
      openScene('The model, with its fmGraph board, arrives.'),
      { id: 'use', on: 'excel', seconds: 19, captions: [{ at: 0, text: 'Layout → Use fmGraph boards…: tick, Use.' }],
        act: async (h) => {
          await clickX(h, '#menuLayout'); await clickX(h, '#btnUseGraphBoards');
          await X(h).locator('#graphModal').waitFor({ state: 'visible' });
          await h.wait(2000, X(h));
          await clickX(h, '#graphUse');
          await h.wait(1500, X(h));
        } },
      genScene('Profit'),
      { id: 'dash', seconds: 7, card: { kind: 'points', title: 'The Dashboard tab', lines: ['A scroll bar per slider', 'The bars and charts, as Excel charts', 'Scenarios as Global Cases'] } },
      { id: 'ipad', seconds: 6, card: { kind: 'statement', lines: ['Works in Excel on Windows,', 'Mac and iPad.'], bits: [] } },
      { id: 'more', seconds: 5, card: { kind: 'statement', lines: ['Tornado and Spider', 'become analyses.'], bits: ['🌪'] } },
    ],
    learned: ['Use fmGraph boards: one window', 'Sliders become scroll bars', 'Charts become Excel charts'] },

  { id: 'F13', title: 'The workbook from your phone', lessons: ['5.12'], device: 'phone', document: profitDoc(),
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['A workbook,', 'from your pocket.'], bits: ['📊', '⇪', '.xlsx'] },
    scenes: [
      { id: 'menu', seconds: 10, captions: [{ at: 0, text: 'fmIDE on a phone: ☰ → 📊 Make Excel.' }],
        act: async (h) => { await h.page.locator('#phoneNav').waitFor(); await h.tap(h.page.locator('#phoneNav button', { hasText: /More|☰/ }).first()); await h.wait(1800); } },
      { id: 'open', seconds: 13, captions: [{ at: 0, text: 'ExcelExporter: one screen.' }],
        act: async (h) => {
          const item = h.page.locator('button, li', { hasText: /Make Excel/ }).first();
          const [w] = await Promise.all([h.page.context().waitForEvent('page'), h.tap(item)]);
          await w.waitForLoadState(); h.pages.excel = w;
          await h.wait(2500, w);
        } },
      { id: 'make', on: 'excel', seconds: 12, captions: [{ at: 0, text: 'Tabs, file name, ⬇ Make the workbook.' }],
        act: async (h) => { await spotX(h, '#phoneTabs', 1500); await spotX(h, '#phoneMake', 2000); } },
      { id: 'share', seconds: 6, card: { kind: 'statement', lines: ['Straight to the share sheet:', 'Mail, Files, Excel.'], bits: ['⇪'] } },
      { id: 'same', seconds: 6, card: { kind: 'statement', lines: ['The same workbook', 'as on a computer.'], bits: [] } },
    ],
    learned: ['☰ → Make Excel on a phone', 'One screen, one button', 'Shared straight from the phone'] },

  { id: 'F14', title: 'Import an Excel model', lessons: ['7.1', '7.2'], app: 'excel', zoom: 1,
    hook: { lines: ['Already have it in Excel?', 'Bring it in.'], bits: ['.xlsx', '→', 'fmIDE'] },
    scenes: [
      { id: 'which', seconds: 7, card: { kind: 'points', title: 'Imports well', lines: ['A row per line item, years across', 'Formulas between cells', 'Sheets of the same layout'] } },
      { id: 'pick', on: 'excel', seconds: 12, captions: [{ at: 0, text: 'File → Import Excel model…' }],
        act: async (h) => { await h.importWorkbook('03-two-sheets.xlsx'); await h.wait(1500, X(h)); } },
      { id: 'confirm', on: 'excel', seconds: 14, captions: [{ at: 0, text: 'Each sheet: header row, periods, labels, units.' }],
        act: async (h) => { await spotX(h, '#importSheets', 2500); const r = X(h).locator('#importSheets summary, #importSheets button', { hasText: /Rows/ }).first(); if(await r.count()) await h.click(r, X(h)); await h.wait(2500, X(h)); } },
      { id: 'adjust', on: 'excel', seconds: 8, captions: [{ at: 0, text: 'Wrong guess? Change a box: worked out again.' }],
        act: async (h) => { await spotX(h, '#importSheets input', 2500); } },
      { id: 'safe', seconds: 6, card: { kind: 'statement', lines: ['Read, never run:', 'no macros, no links out.'], bits: ['🔒'] } },
    ],
    learned: ['File → Import Excel model…', 'Check each sheet’s layout', 'Read safely, never run'] },

  { id: 'F15', title: 'What the import builds, and the check', lessons: ['7.3', '7.4'], app: 'excel', zoom: 1,
    setup: async (h) => { await h.importWorkbook('03-two-sheets.xlsx'); },
    hook: { lines: ['Rebuilt as a model,', 'checked against Excel.'], bits: ['✓', 'agree', 'Calc'] },
    scenes: [
      { id: 'import', on: 'excel', seconds: 10, captions: [{ at: 0, text: 'Import: a canvas per sheet, a box per row.' }],
        act: async (h) => { await clickX(h, '#importOk'); await X(h).locator('#importReportModal').waitFor({ state: 'visible' }); await h.wait(1500, X(h)); } },
      { id: 'report', on: 'excel', seconds: 15, captions: [{ at: 0, text: 'The report: every number checked against Excel.' }],
        act: async (h) => { await spotX(h, '#importCheckSummary', 2500); await spotX(h, '#importRoundTrip', 2000); } },
      { id: 'odd', on: 'excel', seconds: 9, captions: [{ at: 0, text: 'What differs, and why, in plain words.' }],
        act: async (h) => { await spotX(h, '#importDifferHead', 1500); await spotX(h, '#importOddHead', 1500); } },
      { id: 'builds', seconds: 7, card: { kind: 'points', title: 'It builds', lines: ['Inputs from typed numbers', 'Operators from formulas', 'Aliases across sheets'] } },
      { id: 'limits', seconds: 6, card: { kind: 'statement', lines: ['What it can’t rebuild', 'is listed, never guessed.'], bits: [] } },
    ],
    learned: ['A canvas per sheet', 'Every number checked', 'Differences explained'] },

  { id: 'F16', title: 'Save for fmIDE and carry on', lessons: ['7.5'], app: 'excel', zoom: 1,
    setup: async (h) => { await h.importWorkbook('03-two-sheets.xlsx'); await X(h).locator('#importOk').click(); await X(h).locator('#importReportModal').waitFor({ state: 'visible' }); },
    hook: { lines: ['From Excel', 'to boxes and arrows.'], bits: ['.fmide', '📂', '→'] },
    scenes: [
      { id: 'save', on: 'excel', seconds: 15, captions: [{ at: 0, text: 'Save for fmIDE: a .fmide document.' }],
        act: async (h) => {
          const [dl] = await Promise.all([X(h).waitForEvent('download', { timeout: 6000 }).catch(() => null), h.click(ex(h, '#importSave'), X(h))]);
          if(dl){ h.data.fmide = require('path').join(h.tmp, 'imported.fmide'); await dl.saveAs(h.data.fmide); }
          // fmIDE in a window of its own, for the next scene.
          const p = await X(h).context().newPage();
          await p.goto(require('../film.js').ORIGIN + 'fmIDE.html');
          await p.waitForFunction(() => window.fm && fm.nodes);
          const wc = p.locator('#welcomeCard .welcome-close'); if(await wc.count()) await wc.click();
          h.pages.second = p;
          await h.wait(800, X(h));
        } },
      { id: 'open', on: 'second', seconds: 18, captions: [{ at: 0, text: 'Open it in fmIDE: Inputs and Calc canvases.' }],
        act: async (h) => {
          const p = h.pages.second;
          await h.spot(p.locator('.rb-tab', { hasText: /^File$/ }), p);
          if(h.data.fmide) await p.locator('#fileInputDocument').setInputFiles(h.data.fmide);
          await p.waitForTimeout(1500);
          await p.evaluate(() => { try{ fm.command('zoomFit'); }catch(e){} });
          await p.waitForTimeout(1500);
          await p.evaluate(() => { try{ fm.command('nextCanvas'); fm.command('zoomFit'); }catch(e){} });
          await p.waitForTimeout(2000);
        } },
      { id: 'layout', seconds: 7, card: { kind: 'statement', lines: ['Its Excel layout', 'goes with it.'], bits: ['📎'] } },
      { id: 'next', seconds: 7, card: { kind: 'points', title: 'Then', lines: ['Change inputs, add canvases', 'Templates, fmGraph, showcases', 'Back to Excel any time'] } },
    ],
    learned: ['Save for fmIDE', 'Open it with File → Open…', 'Carry on as in any model'] },

  { id: 'F17', title: 'Actuals, forecasts and long sheets', lessons: ['7.6', '7.7'], app: 'excel', zoom: 1,
    hook: { lines: ['Actuals typed,', 'forecast calculated.', 'Same row.'], bits: ['A', 'F', '🕒', '§'] },
    scenes: [
      { id: 'pick', on: 'excel', seconds: 11, captions: [{ at: 0, text: 'A row with typed actuals, then formulas…' }],
        act: async (h) => { await h.importWorkbook('05-actuals-forecast.xlsx'); await h.wait(1500, X(h)); } },
      { id: 'rows', on: 'excel', seconds: 12, captions: [{ at: 0, text: '…becomes one rectangle, 🕒 on its actual years.' }],
        act: async (h) => { const r = X(h).locator('#importSheets summary, #importSheets button', { hasText: /Rows/ }).first(); if(await r.count()) await h.click(r, X(h)); await h.wait(3000, X(h)); } },
      { id: 'import', on: 'excel', seconds: 10, captions: [{ at: 0, text: 'Import: checked, every period.' }],
        act: async (h) => { await clickX(h, '#importOk'); await X(h).locator('#importReportModal').waitFor({ state: 'visible' }); await h.wait(2000, X(h)); } },
      { id: 'sections', seconds: 8, card: { kind: 'points', title: 'Long sheets', lines: ['Headings with blank rows above', 'One canvas per section', 'Ticked for sheets over 40 rows'] } },
      { id: 'own', seconds: 6, card: { kind: 'statement', lines: ['🕒 keeps the actuals;', 'the forecast stays a formula.'], bits: ['🕒'] } },
    ],
    learned: ['Actuals and forecast in one box', 'A canvas per section', 'Checked in every period'] },

  { id: 'F18', title: 'The round trip', lessons: ['7.8', '7.9'], app: 'excel', zoom: 1,
    setup: async (h) => { await h.importWorkbook('07-number-formats.xlsx'); await X(h).locator('#importOk').click(); await X(h).locator('#importReportModal').waitFor({ state: 'visible' }); await X(h).locator('#importReportClose').click(); },
    hook: { lines: ['Excel in,', 'Excel out.', 'Same numbers.'], bits: ['↻', '.xlsx', '#,##0'] },
    scenes: [
      { id: 'rows', on: 'excel', seconds: 14, captions: [{ at: 0, text: 'Rows in the original’s order, its formats kept.' }],
        act: async (h) => { await spotX(h, '#rowsPanel', 3000); } },
      { id: 'generate', on: 'excel', seconds: 12, captions: [{ at: 0, text: '⬇ Generate: a fresh workbook.' }],
        act: async (h) => { const [dl] = await Promise.all([X(h).waitForEvent('download'), h.click(ex(h, '#btnGenerate'), X(h))]); await dl.path(); await h.wait(1200, X(h)); } },
      { id: 'check', seconds: 8, card: { kind: 'points', title: 'The round trip', lines: ['Its numbers checked against the original', 'Number formats as they were', 'Its look from your Excel style'] } },
      { id: 'why', seconds: 7, card: { kind: 'statement', lines: ['Messy workbook in,', 'clean model out.'], bits: ['✨'] } },
      { id: 'look', seconds: 6, card: { kind: 'statement', lines: ['Keep its look,', 'or use your style.'], bits: ['🎨'] } },
    ],
    learned: ['Order and formats are kept', 'Generate a clean workbook', 'Checked against the original'] },

  { id: 'F19', title: 'Import safely: limits and fixes', lessons: ['7.10'], app: 'excel', zoom: 1,
    hook: { lines: ['Something didn’t import?', 'It says what, and why.'], bits: ['⚠', '?', '✓'] },
    scenes: [
      { id: 'pick', on: 'excel', seconds: 10, captions: [{ at: 0, text: 'A workbook with things it can’t rebuild…' }],
        act: async (h) => { await h.importWorkbook('04-not-supported.xlsx'); await h.wait(1500, X(h)); } },
      { id: 'notes', on: 'excel', seconds: 12, captions: [{ at: 0, text: '…named before you import, in plain words.' }],
        act: async (h) => { await spotX(h, '#importNotes', 3000); } },
      { id: 'report', on: 'excel', seconds: 10, captions: [{ at: 0, text: 'The report lists what stays a typed number.' }],
        act: async (h) => { await clickX(h, '#importOk'); await X(h).locator('#importReportModal').waitFor({ state: 'visible' }); await spotX(h, '#importOddHead', 2500); } },
      { id: 'safe', seconds: 8, card: { kind: 'points', title: 'Safe by design', lines: ['Macros and links are never run', 'Sizes and depth are limited', 'Everything shown as plain text'] } },
      { id: 'fix', seconds: 7, card: { kind: 'statement', lines: ['Fix the workbook,', 'import again.'], bits: ['↻'] } },
    ],
    learned: ['Problems named before import', 'Nothing is run', 'Fix and import again'] },
];

module.exports = { EPISODES };
