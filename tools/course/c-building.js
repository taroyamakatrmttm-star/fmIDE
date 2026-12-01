// Section C of the video course (tools/course.js): building bigger — canvases, aliases, blocks,
// vertical blocks, plugs and sockets, building faster, zoom, the canvas look, the same numbers
// in fmIDE and Excel, units through blocks, and fmIDE on a tablet and a phone. From the manual's
// lessons 2.6–2.14, whose steps and numbers they follow. Filmed at 125%, as from section B.
'use strict';

const ZOOM = 1.25;
const W = 150, H = 64;
const P5 = ['Period 1', 'Period 2', 'Period 3', 'Period 4', 'Period 5'];
const rect = (id, x, y, text, extra) => Object.assign({ id, type: 'value', x, y, w: W, h: H, text }, extra || {});
const op = (id, x, y, text) => ({ id, type: 'operator', x, y, text });
const edge = (id, from, to, extra) => Object.assign({ id, from, to }, extra || {});

// The corkscrew of lesson 2.3 (Closing 120, 140, 160, 180, 200).
const CORKSCREW = { name: 'Corkscrew',
  nodes: [rect('o', 30, 20, 'Opening\n100', { literalPeriods: [0] }), rect('a', 30, 150, 'Additions\n20'), op('p', 260, 95, '+'), rect('c', 380, 80, 'Closing'), { id: 's', type: 'periodShift', x: 260, y: 230, shift: -1 }],
  edges: [edge('e1', 'o', 'p'), edge('e2', 'a', 'p'), edge('e3', 'p', 'c'), edge('e4', 'c', 's'), edge('e5', 's', 'o')] };

// A Tax canvas made a block: Profit in, Tax out (lesson 2.7.1).
const TAX = { name: 'Tax',
  nodes: [rect('tp', 30, 20, 'Profit\n100', { blockRole: 'input' }), rect('tr', 30, 140, 'Tax rate\n0.3'), op('tm', 260, 85, '×'), rect('tt', 380, 70, 'Tax', { blockRole: 'output' })],
  edges: [edge('t1', 'tp', 'tm'), edge('t2', 'tr', 'tm'), edge('t3', 'tm', 'tt')] };

// The depreciation block of lesson 2.7.2: each vintage depreciates its Capex over two years.
const DEPRECIATION = { name: 'Depreciation',
  // Laid out left to right in reading order: −, ÷ and the comparisons read their inputs by
  // where they sit (Now left of Vintage, Age left of Life and Zero, Capex left of Life).
  nodes: [
    op('pp', 10, 25, 'period'), rect('dn', 90, 10, 'Now'), rect('dc', 10, 250, 'Capex\n0', { blockRole: 'input' }),
    rect('dv', 290, 100, 'Vintage\n1', { blockRole: 'index' }),
    op('m1', 470, 60, '−'), rect('da', 530, 40, 'Age'),
    rect('dl', 730, 130, 'Life\n2'), rect('dz', 730, 220, 'Zero\n0'),
    op('l1', 920, 120, '<'), rect('di', 980, 100, 'In life'),
    op('g1', 920, 240, '≥'), rect('ds', 980, 220, 'Started'),
    op('d1', 920, 330, '÷'), op('x1', 1160, 180, '×'), rect('dch', 1220, 160, 'Charge', { blockRole: 'output' }),
  ],
  edges: [edge('f1', 'pp', 'dn'), edge('f2', 'dn', 'm1'), edge('f3', 'dv', 'm1'), edge('f4', 'm1', 'da'), edge('f5', 'da', 'l1'), edge('f6', 'dl', 'l1'), edge('f7', 'l1', 'di'),
    edge('f8', 'da', 'g1'), edge('f9', 'dz', 'g1'), edge('f10', 'g1', 'ds'), edge('f11', 'dc', 'd1'), edge('f12', 'dl', 'd1'), edge('f13', 'd1', 'x1'), edge('f14', 'di', 'x1'), edge('f15', 'ds', 'x1'), edge('f16', 'x1', 'dch')] };

const step = async (h, n, ms = 1100) => { for(let i = 0; i < n; i++){ await h.command('nextPeriod'); await h.wait(ms); } };
const tab = (h, name) => h.page.locator('#canvasTabs .canvas-tab, .canvas-tab', { hasText: name }).first();

const EPISODES = [
  { id: 'C01', title: 'Canvases: one model, many sheets', lessons: ['2.6'], zoom: ZOOM,
    document: { name: 'Corkscrew.fmide', periods: P5, canvases: [CORKSCREW] },
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Too much for one sheet?', 'Add a canvas.'], bits: ['+', 'Summary', 'Alt+PgDn', 'tab'] },
    scenes: [
      { id: 'new', seconds: 9, captions: [{ at: 0, text: 'Model → New Canvas: another sheet, a new tab.' }],
        act: async (h) => { await h.command('newCanvas'); await h.wait(800); await h.fm(() => fm.renameCanvas('@current', 'Summary')); await h.spot(tab(h, 'Summary')); await h.wait(1200); } },
      { id: 'build', seconds: 10, captions: [{ at: 0, text: 'Each canvas holds its own boxes.' }],
        act: async (h) => { await h.addRect(['Fee rate', '0.1']); await h.place('Fee rate', 30, 150); await h.wait(600); } },
      { id: 'switch', seconds: 10, captions: [{ at: 0, text: 'Alt+Page Up / Down: from tab to tab.' }],
        act: async (h) => { await h.keys('Alt+PageUp'); await h.wait(1500); await h.keys('Alt+PageDown'); await h.wait(1500); await h.keys('Alt+PageDown'); await h.wait(1200); } },
      { id: 'tabs', seconds: 9, captions: [{ at: 0, text: 'The Model tab: rename, move, clear, delete.' }],
        act: async (h) => {
          await h.click(h.page.locator('.rb-tab', { hasText: /^Model$/ }), h.page, { spot: false });
          for(const c of ['renameCanvas', 'moveCanvasLeft', 'moveCanvasRight', 'deleteCanvas']){ const b = h.page.locator(`#ribbon [data-tip-cmd="${c}"]:visible`).first(); if(await b.count()){ await h.spot(b); await h.glide(b); await h.wait(500); } }
        } },
      { id: 'excel', seconds: 5, card: { kind: 'statement', lines: ['Each canvas', 'becomes an Excel tab.'], bits: [] } },
      { id: 'more', seconds: 5, card: { kind: 'points', title: 'Good to know', lines: ['Drag a tab to move it', 'A canvas grows to hold every box'] } },
    ],
    learned: ['New Canvas adds a sheet', 'Alt+Page Up / Down moves between them', 'Each canvas is an Excel tab'] },

  { id: 'C02', title: 'Aliases: one value, anywhere', lessons: ['2.6'], zoom: ZOOM,
    document: { name: 'Corkscrew.fmide', periods: P5, canvases: [CORKSCREW, { name: 'Summary', nodes: [rect('fr', 30, 150, 'Fee rate\n0.1'), op('fx', 260, 100, '×'), rect('fe', 380, 85, 'Fee')], edges: [edge('g1', 'fr', 'fx'), edge('g2', 'fx', 'fe')] }] },
    setup: async (h) => { await h.fm(() => { fm.switchCanvas('Summary'); fm.evaluate(); }); },
    hook: { lines: ['Need Closing on another sheet?', 'Don’t copy it. Alias it.'], bits: ['🔗', 'Closing', '='] },
    scenes: [
      { id: 'alias', seconds: 12, captions: [{ at: 0, text: 'Add Alias: pick a canvas, then a rectangle.' }],
        act: async (h) => {
          await h.command('addAlias');
          await h.click(h.dialog().locator('.picker-row', { hasText: 'Corkscrew' }));
          await h.wait(500);
          await h.click(h.dialog().locator('.picker-row, button', { hasText: /^Closing/ }).first());
          await h.wait(500);
          const id = await h.fm(() => fm.nodes().filter(n => n.type === 'alias').pop().id);
          await h.fm((id) => fm.moveTo('#' + id, 30, 20), id);
          await h.wait(800);
        } },
      { id: 'wire', seconds: 11, captions: [{ at: 0, text: 'It always shows the same value. Wire it in.' }],
        act: async (h) => {
          const al = h.page.locator('#canvas .node.alias').first();
          await h.P.drag(h.page, al, await h.node({ op: '×' }), 'right');
          await h.keys('F9');
          await h.spot(await h.node('Fee'));
          await h.wait(1200);
        } },
      { id: 'years', seconds: 11, captions: [{ at: 0, text: 'Fee: 12, 14, 16, 18, 20.' }], act: async (h) => { await step(h, 4, 1300); } },
      { id: 'altdrag', seconds: 9, captions: [{ at: 0, text: 'Quicker: Alt-drag a rectangle for an alias.' }],
        act: async (h) => {
          const f = await h.node('Fee'); const b = await f.boundingBox();
          await h.P.glide(h.page, { x: b.x + b.width / 2, y: b.y + b.height / 2 });
          await h.page.keyboard.down('Alt'); await h.page.mouse.down();
          await h.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 150, { steps: 25 });
          await h.page.mouse.up(); await h.page.keyboard.up('Alt');
          await h.wait(1500);
        } },
      { id: 'quick', seconds: 6, card: { kind: 'points', title: 'Good to know', lines: ['🔗 on an alias: show another one', 'An alias is a stand-in, never a copy'] } },
    ],
    learned: ['An alias shows a rectangle anywhere', 'Arrows can start from it', 'Alt-drag makes one fast'] },

  { id: 'C03', title: 'Blocks: build once, use many times', lessons: ['2.7'], zoom: ZOOM,
    document: { name: 'Company.fmide', periods: ['Period 1'], canvases: [TAX, { name: 'Company', nodes: [rect('cp', 30, 40, 'Company profit\n1000'), rect('ct', 420, 40, 'Company tax')] }] },
    setup: async (h) => { await h.fm(() => { fm.switchCanvas('Company'); fm.evaluate(); }); },
    hook: { lines: ['Tax worked out once.', 'Used everywhere.'], bits: ['⇄', 'Input', 'Output', '30%'] },
    scenes: [
      { id: 'inside', seconds: 13, captions: [{ at: 0, text: 'A canvas whose ⇄ marks inputs and outputs…' }],
        act: async (h) => { await h.click(tab(h, 'Tax'), h.page, { spot: false }); await h.wait(500); await h.spot(await h.node('Profit')); await h.wait(1500); await h.spot(await h.node('Tax')); await h.wait(1500); } },
      { id: 'add', seconds: 11, captions: [{ at: 0, text: '…is a block: Add Block, choose Tax.' }],
        act: async (h) => {
          await h.click(tab(h, 'Company'), h.page, { spot: false });
          await h.command('addBlock');
          await h.click(h.dialog().locator('.picker-row', { hasText: 'Tax' }).first());
          await h.wait(500);
          const id = await h.fm(() => fm.nodes().filter(n => n.type === 'blockInstance').pop().id);
          await h.fm((id) => fm.moveTo('#' + id, 220, 30), id);
          await h.wait(800);
        } },
      { id: 'wire', seconds: 13, captions: [{ at: 0, text: 'Profit in on the left, Tax out on the right: 300.' }],
        act: async (h) => {
          const b = h.page.locator('#canvas .node.blockInstance').first();
          await h.glide(await h.node('Company profit')); await h.glide(b);
          await h.fm(() => { const b = fm.nodes().find(n => n.type === 'blockInstance').id; fm.connect('Company profit', '#' + b, '', 'Profit'); fm.connect('#' + b, 'Company tax', 'Tax'); });
          await h.glide(await h.node('Company tax'));
          await h.keys('F9');
          await h.spot(await h.node('Company tax'));
          await h.wait(1200);
        } },
      { id: 'again', seconds: 10, captions: [{ at: 0, text: 'Again, with other inputs: 400 in, 120 out.' }],
        act: async (h) => {
          await h.fm(() => {
            fm.createRect({ x: 30, y: 190, name: 'Division profit', value: '400' });
            const b = fm.createBlock({ x: 220, y: 180, block: 'Tax' });
            fm.createRect({ x: 420, y: 190, name: 'Division tax' });
            const id = Array.isArray(b) ? b[0] : b;
            fm.connect('Division profit', '#' + id, '', 'Profit'); fm.connect('#' + id, 'Division tax', 'Tax');
          });
          await h.keys('F9'); await h.spot(await h.node('Division tax')); await h.wait(1500);
        } },
    ],
    learned: ['⇄ marks a block’s inputs and outputs', 'Add Block puts it on any canvas', 'One calculation, used many times'] },

  { id: 'C04', title: 'Vertical blocks: one copy per year', lessons: ['2.7'], zoom: 1,
    document: { name: 'Assets.fmide', periods: P5, canvases: [DEPRECIATION, { name: 'Assets', nodes: [rect('sp', 30, 40, 'Spend\n100', { periodValues: [100, 0, 50, 0, 0] }), rect('dep', 520, 40, 'Depreciation charge')] }] },
    setup: async (h) => { await h.fm(() => { fm.switchCanvas('Assets'); fm.evaluate(); }); },
    hook: { lines: ['Spend in year 1 and year 3.', 'Each depreciated its own way.'], bits: ['vintage', '1', '2', '3', 'Σ'] },
    scenes: [
      { id: 'inside', seconds: 10, captions: [{ at: 0, text: 'Inside: one vintage’s depreciation, over two years.' }],
        act: async (h) => { await h.click(tab(h, 'Depreciation'), h.page, { spot: false }); await h.command('zoomFit'); await h.wait(1200); await h.spot(await h.node('Vintage')); await h.wait(1500); await h.spot(await h.node('Charge')); await h.wait(1200); } },
      { id: 'add', seconds: 11, captions: [{ at: 0, text: 'Add Block, tick Vertical: a copy per period.' }],
        act: async (h) => {
          await h.click(tab(h, 'Assets'), h.page, { spot: false });
          await h.command('addBlock');
          await h.click(h.dialog().locator('input[type=checkbox]').first());
          await h.click(h.dialog().locator('.picker-row', { hasText: 'Depreciation' }).first());
          await h.wait(500);
          const id = await h.fm(() => fm.nodes().filter(n => n.type === 'blockInstance').pop().id);
          await h.fm((id) => fm.moveTo('#' + id, 250, 30), id);
          await h.wait(600);
        } },
      { id: 'indexed', seconds: 11, captions: [{ at: 0, text: 'Indexed: copy i reads Spend in period i.' }],
        act: async (h) => {
          await h.fm(() => { const b = fm.nodes().find(n => n.type === 'blockInstance').id; fm.connect('Spend', '#' + b, '', 'Capex'); fm.connect('#' + b, 'Depreciation charge', 'Charge'); });
          await h.wait(500);
          const t = h.page.locator('.vindex-toggle').first();
          if(await t.count()) await h.click(t);
          else await h.fm(() => { const b = fm.nodes().find(n => n.type === 'blockInstance').id; fm.setPortMode('#' + b, 'Capex', true); });
          await h.keys('F9');
          await h.spot(await h.node('Depreciation charge'));
          await h.wait(1000);
        } },
      { id: 'years', seconds: 10, captions: [{ at: 0, text: 'Charge: 50, 50, 25, 25, 0.' }], act: async (h) => { await step(h, 4, 1300); } },
      { id: 'more', seconds: 5, card: { kind: 'points', title: 'Good to know', lines: ['Broadcast: every copy sees one value', 'Σ on the output: sum, max, min…', 'In Excel: a tab per vintage, if you like'] } },
    ],
    learned: ['Vertical: one copy per period', 'Indexed inputs read their own period', 'Copies are added up by default'] },

  { id: 'C05', title: 'Plugs and sockets: wired by name', lessons: ['2.8'], zoom: ZOOM,
    document: { name: 'Cash.fmide', periods: ['Period 1'], canvases: [
      { name: 'P&L', nodes: [rect('in', 30, 40, 'Interest\n40')] },
      { name: 'Cash', nodes: [rect('oc', 30, 40, 'Operating cash\n500'), op('mi', 260, 70, '−'), rect('ca', 380, 55, 'Cash after interest')], edges: [edge('h1', 'oc', 'mi'), edge('h2', 'mi', 'ca')] }] },
    setup: async (h) => { await h.fm(() => { fm.switchCanvas('P&L'); fm.evaluate(); }); },
    hook: { lines: ['No arrows across canvases.', 'Just a name.'], bits: ['🔌', '⚡', 'Interest cost'] },
    scenes: [
      { id: 'plug', seconds: 11, captions: [{ at: 0, text: '🔌 a plug on Interest: “Interest cost”.' }],
        act: async (h) => {
          const n = await h.node('Interest');
          await h.click(n, h.page, { spot: false });
          await h.click(n.locator('.plug-btn'));
          const input = h.page.locator('.plug-editor input').first();
          await input.waitFor();
          await h.type('Interest cost');
          await h.page.keyboard.press('Enter');
          await h.page.keyboard.press('Escape');
          await h.wait(800);
        } },
      { id: 'socket', seconds: 11, captions: [{ at: 0, text: '⚡ a socket with the same name, on Cash.' }],
        act: async (h) => {
          await h.click(tab(h, 'Cash'), h.page, { spot: false });
          await h.spot(await h.node({ op: '−' }));
          await h.fm(() => { const id = fm.nodes().find(n => n.type === 'operator').id; fm.setSocket('#' + id, 'Interest cost'); });
          await h.keys('F9');
          await h.wait(1500);
        } },
      { id: 'result', seconds: 9, captions: [{ at: 0, text: 'Plugged in: 500 − 40 = 460.' }],
        act: async (h) => { await h.spot(await h.node('Cash after interest')); await h.wait(2500); } },
      { id: 'two', seconds: 10, captions: [{ at: 0, text: 'Two plugs, one socket: added up, and ⚡ ×2.' }],
        act: async (h) => {
          await h.click(tab(h, 'P&L'), h.page, { spot: false });
          await h.fm(() => { fm.createRect({ x: 30, y: 170, name: 'Lease interest', value: '10' }); fm.addPlug('Lease interest', 'Interest cost'); });
          await h.wait(800);
          await h.click(tab(h, 'Cash'), h.page, { spot: false });
          await h.keys('F9'); await h.spot(await h.node({ op: '−' })); await h.wait(1500);
        } },
      { id: 'rules', seconds: 6, card: { kind: 'points', title: 'Good to know', lines: ['Several plugs on one rectangle', 'An empty socket gives 0', 'Recipes wire their parts this way'] } },
    ],
    learned: ['A plug feeds every socket of its name', 'On any canvas, no arrows', 'Recipes are wired this way'] },

  { id: 'C06', title: 'Add many rectangles at once', lessons: ['2.9'], zoom: ZOOM,
    hook: { lines: ['Twenty line items?', 'One window.'], bits: ['Revenue', 'Costs', 'Profit', 'Margin', '↵'] },
    scenes: [
      { id: 'open', seconds: 14, captions: [{ at: 0, text: 'Add Many Rectangles…: a name per row.' }],
        act: async (h) => {
          await h.command('addManyRects');
          const box = h.dialog();
          const names = box.locator('.add-many-name');
          const vals = box.locator('.add-many-value');
          for(const [i, n, v] of [[0, 'Revenue', '5000'], [1, 'Costs', '4600'], [2, 'Profit', '']]){
            await h.P.fill(h.page, names.nth(i), n);
            if(v) await h.P.fill(h.page, vals.nth(i), v);
          }
        } },
      { id: 'layout', seconds: 9, captions: [{ at: 0, text: 'Column, row or grid. Add: one step.' }],
        act: async (h) => {
          const box = h.dialog();
          await h.click(box.locator('input[type=radio][value=row]'));
          await h.wait(600);
          await h.click(box.locator('button.primary').last());
          await h.wait(1200);
        } },
      { id: 'chain', seconds: 10, captions: [{ at: 0, text: 'Ctrl+Enter: save, and start the next below.' }],
        act: async (h) => {
          const p = await h.node('Profit');
          await p.dblclick();
          await h.page.locator('#canvas textarea').waitFor();
          await h.keys('ControlOrMeta+Enter');
          await h.type('Margin');
          await h.page.keyboard.press('Enter');
          await h.wait(1000);
        } },
      { id: 'undo', seconds: 9, captions: [{ at: 0, text: 'One Undo takes the whole batch away.' }],
        act: async (h) => { await h.keys('ControlOrMeta+Z'); await h.keys('ControlOrMeta+Z'); await h.wait(1500); await h.keys('ControlOrMeta+Shift+Z'); await h.keys('ControlOrMeta+Shift+Z'); await h.wait(1000); } },
      { id: 'paste', seconds: 5, card: { kind: 'statement', lines: ['Or paste a list', 'straight from Excel.'], bits: ['name', 'value', 'unit'] } },
    ],
    learned: ['Add Many Rectangles: one window', 'Column, row or grid, one undo', 'Ctrl+Enter starts the next one'] },

  { id: 'C07', title: 'Snap, align, copy', lessons: ['2.9'], zoom: 1,
    document: { name: 'Tidy.fmide', periods: ['Period 1'], canvas: 'Canvas 1',
      nodes: [rect('a', 40, 30, 'Revenue\n5000'), rect('b', 300, 140, 'Costs\n4600'), rect('c', 120, 280, 'Profit'), rect('d', 520, 60, 'Margin')] },
    hook: { lines: ['Messy canvas?', 'Tidy in seconds.'], bits: ['⇤', '⇥', '↔', 'Ctrl+C', 'Ctrl+V'] },
    scenes: [
      { id: 'snap', seconds: 12, captions: [{ at: 0, text: 'Drag: blue lines show when edges line up.' }],
        act: async (h) => {
          const b = await h.node('Costs');
          const box = await b.boundingBox();
          await h.P.glide(h.page, { x: box.x + 40, y: box.y + 20 });
          await h.page.mouse.down();
          await h.page.mouse.move(box.x - 210, box.y + 30, { steps: 30 });
          await h.wait(900);
          await h.page.mouse.up();
          await h.wait(600);
        } },
      { id: 'align', seconds: 11, captions: [{ at: 0, text: 'Select them, then Align Left, Distribute.' }],
        act: async (h) => {
          await h.keys('ControlOrMeta+A');
          await h.command('alignLeft');
          await h.wait(800);
          await h.command('distV');
          await h.wait(1000);
        } },
      { id: 'copy', seconds: 9, captions: [{ at: 0, text: 'Copy and paste land in free space.' }],
        act: async (h) => { await h.keys('ControlOrMeta+C'); await h.keys('ControlOrMeta+V'); await h.wait(1500); } },
      { id: 'dup', seconds: 10, captions: [{ at: 0, text: 'Ctrl-drag: a copy, right where you drop it.' }],
        act: async (h) => {
          await h.page.mouse.click(900, 520);
          const m = await h.node('Margin'); const b = await m.boundingBox();
          await h.P.glide(h.page, { x: b.x + 40, y: b.y + 20 });
          await h.page.keyboard.down('Control'); await h.page.mouse.down();
          await h.page.mouse.move(b.x + 260, b.y + 60, { steps: 25 });
          await h.page.mouse.up(); await h.page.keyboard.up('Control');
          await h.wait(1500);
        } },
      { id: 'tips', seconds: 5, card: { kind: 'points', title: 'Good to know', lines: ['Alt while dragging: no snapping', 'New boxes never land on others'] } },
    ],
    learned: ['Snapping lines up edges and gaps', 'Align and distribute in one click', 'Copy, paste: never on top'] },

  { id: 'C08', title: 'Zoom: see it all, or up close', lessons: ['2.10'], zoom: 1, start: 'sample',
    hook: { lines: ['25%.', '200%.', 'Everything still works.'], bits: ['−', '+', 'Fit', 'Ctrl+0'] },
    setup: async (h) => { await h.fm(() => {}); const w = h.page.locator('#welcomeCard .welcome-close'); if(await w.count()) await w.click(); },
    scenes: [
      { id: 'fit', seconds: 8, captions: [{ at: 0, text: 'View → Zoom to Fit: the whole canvas.' }],
        act: async (h) => { await h.command('zoomFit'); await h.wait(1500); } },
      { id: 'wheel', seconds: 10, captions: [{ at: 0, text: 'Ctrl + wheel zooms around the pointer.' }],
        act: async (h) => {
          const n = await h.node('Volume'); const b = await n.boundingBox();
          await h.P.glide(h.page, { x: b.x + b.width / 2, y: b.y + b.height / 2 });
          await h.page.keyboard.down('Control');
          for(let i = 0; i < 6; i++){ await h.page.mouse.wheel(0, -120); await h.wait(250); }
          await h.page.keyboard.up('Control');
          await h.wait(1000);
        } },
      { id: 'keys', seconds: 9, captions: [{ at: 0, text: 'Ctrl+0: back to 100%. The control shows it.' }],
        act: async (h) => { await h.keys('ControlOrMeta+0'); await h.wait(800); await h.spot(h.page.locator('.zoom-control, #zoomControl').first()); await h.wait(1500); } },
      { id: 'selection', seconds: 9, captions: [{ at: 0, text: 'Select some boxes: Zoom to Selection.' }],
        act: async (h) => { await h.fm(() => fm.select(['Unit Price', 'Volume'])); await h.command('zoomSelection'); await h.wait(1800); } },
      { id: 'menu', seconds: 6, captions: [{ at: 0, text: 'Click the % for every level.' }],
        act: async (h) => { const z = h.page.locator('.zoom-value, .zoom-control button').filter({ hasText: '%' }).first(); if(await z.count()) await h.click(z); await h.wait(1800); await h.page.keyboard.press('Escape'); } },
      { id: 'own', seconds: 5, card: { kind: 'points', title: 'Good to know', lines: ['Each canvas keeps its own zoom', 'Never saved in a file', 'Pinch on a tablet'] } },
    ],
    learned: ['Zoom to Fit and to Selection', 'Ctrl + wheel, Ctrl+0', 'Everything works at any zoom'] },

  { id: 'C09', title: 'The canvas look', lessons: ['2.11'], zoom: ZOOM,
    document: { name: 'Look.fmide', periods: ['Period 1'], canvas: 'Canvas 1',
      nodes: [rect('p', 30, 30, 'Price\n12.5\n$'), rect('q', 30, 150, 'Quantity\n80'), op('m', 260, 95, '×'), rect('r', 380, 80, 'Revenue')],
      edges: [edge('e1', 'p', 'm'), edge('e2', 'q', 'm'), edge('e3', 'm', 'r')] },
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Inputs look like inputs.', 'At a glance.'], bits: ['🎨', '0.00', '#', 'fill'] },
    scenes: [
      { id: 'roles', seconds: 13, captions: [{ at: 0, text: 'Format Presets: one look for every input.' }],
        act: async (h) => {
          await h.command('openFormats');
          await h.wait(800);
          await h.click(h.dialog().locator('button', { hasText: '✎' }).first());
          await h.wait(1800);
        } },
      { id: 'decimals', seconds: 13, captions: [{ at: 0, text: 'Number format, decimals, fill: every input follows.' }],
        act: async (h) => {
          const box = h.dialog();
          const fmt = box.locator('select').first();
          if(await fmt.count()){ await h.spot(fmt); await fmt.selectOption({ label: 'Number' }).catch(() => {}); await h.wait(500); }
          const dec = box.locator('input[type=number]').first();
          if(await dec.count()) await h.P.fill(h.page, dec, '2');
          await h.wait(800);
          const save = box.locator('button.primary').last();
          await h.click(save);
          await h.wait(500);
          const done = h.dialog().locator('button', { hasText: /^Done$/ });
          if(await done.count()) await h.click(done);
          await h.wait(800);
        } },
      { id: 'own', seconds: 10, captions: [{ at: 0, text: '🎨 on one rectangle: a look of its own.' }],
        act: async (h) => { const p = await h.node('Price'); await h.click(p, h.page, { spot: false }); await h.spot(p.locator('.props-btn')); await h.glide(p.locator('.props-btn')); await h.wait(1800); await h.page.keyboard.press('Escape'); } },
      { id: 'share', seconds: 6, card: { kind: 'points', title: 'Presets', lines: ['Named looks you apply again', 'Export and import them to share'] } },
      { id: 'owners', seconds: 5, card: { kind: 'statement', lines: ['Number formats go to Excel.', 'Excel’s look: ExcelExporter.'], bits: [] } },
    ],
    learned: ['Roles: Inputs and Calculations', '🎨 gives one rectangle its own look', 'Number formats travel to Excel'] },

  { id: 'C10', title: 'Same numbers in Excel', lessons: ['2.12'], zoom: ZOOM,
    document: { name: 'Same numbers.fmide', periods: ['2027'], canvas: 'Model', nodes: [rect('a', 30, 30, 'A\n-7'), rect('b', 30, 150, 'B\n3'), rect('m', 400, 80, 'Mod')] },
    hook: { lines: ['MOD(−7, 3)?', 'Both apps say 2.'], bits: ['%', 'MOD', '2', '='] },
    scenes: [
      { id: 'build', seconds: 15, captions: [{ at: 0, text: '−7 % 3: % takes the sign of the divisor.' }],
        act: async (h) => {
          await h.insertOp('%'); await h.place({ op: '%' }, 260, 95);
          await h.arrow('A', { op: '%' }); await h.arrow('B', { op: '%' }); await h.arrow({ op: '%' }, 'Mod');
          await h.page.keyboard.press('Escape');
          await h.keys('F9'); await h.spot(await h.node('Mod')); await h.wait(800);
        } },
      { id: 'to-excel', seconds: 4, captions: [{ at: 0, text: 'To Excel…' }], act: async (h) => { await h.openWindow('openExcelExporter', 'excel'); } },
      { id: 'generate', on: 'excel', seconds: 4, captions: [{ at: 0, text: '…Generate.' }], act: async (h) => { await h.generate('Mod'); } },
      { id: 'sheet', seconds: 5, card: { kind: 'sheet', title: 'Excel: MOD gives 2 as well.', cell: 'Mod' } },
      { id: 'zero', seconds: 11, captions: [{ at: 0, text: 'Nothing wired into an operator? It gives 0.' }],
        act: async (h) => {
          await h.page.bringToFront();
          await h.fm(() => { fm.createOperator({ x: 260, y: 230, op: '+' }); fm.createRect({ x: 400, y: 215, name: 'Nothing in' }); });
          const ids = await h.fm(() => { const o = fm.nodes().filter(n => n.type === 'operator' && n.text === '+').pop().id; return o; });
          await h.fm((o) => fm.connect('#' + o, 'Nothing in'), ids);
          await h.keys('F9'); await h.spot(await h.node('Nothing in')); await h.wait(1500);
        } },
      { id: 'rules', seconds: 8, card: { kind: 'points', title: 'One calculation, two apps', lines: ['a < b < c means a < b and b < c', 'iferror with one input: 0 on an error', 'A broken model is flagged first'] } },
    ],
    learned: ['fmIDE and Excel share one calculation', 'MOD follows Excel’s sign rule', 'ExcelExporter warns of any difference'] },

  { id: 'C11', title: 'Units, worked out for you', lessons: ['2.12'], zoom: ZOOM,
    document: { name: 'Units.fmide', periods: ['Period 1'], canvases: [
      { name: 'Price x Volume', nodes: [rect('pp', 30, 30, 'Price\n50\n$/t', { blockRole: 'input' }), rect('pv', 30, 150, 'Volume\n1\nkt', { blockRole: 'input' }), op('pm', 260, 95, '×'), rect('pr', 380, 80, 'Revenue', { blockRole: 'output' })], edges: [edge('u1', 'pp', 'pm'), edge('u2', 'pv', 'pm'), edge('u3', 'pm', 'pr')] },
      { name: 'Mine', nodes: [rect('mp', 20, 20, 'Gold price\n60\n$/t'), rect('mv', 20, 150, 'Gold volume\n1200\nkt'), rect('mr', 470, 80, 'Gold revenue')] }] },
    setup: async (h) => { await h.fm(() => { fm.switchCanvas('Mine'); fm.evaluate(); }); },
    hook: { lines: ['$/t × kt?', 'That’s $k. Worked out.'], bits: ['$/t', 'kt', '$k', 'UOM'] },
    scenes: [
      { id: 'inside', seconds: 9, captions: [{ at: 0, text: 'A block: Price $/t × Volume kt.' }],
        act: async (h) => { await h.click(tab(h, 'Price x Volume'), h.page, { spot: false }); await h.wait(500); await h.spot(await h.node('Revenue')); await h.wait(1800); await h.click(tab(h, 'Mine'), h.page, { spot: false }); } },
      { id: 'block', seconds: 12, captions: [{ at: 0, text: 'Type the inputs’ units. Add the block…' }],
        act: async (h) => {
          await h.command('addBlock');
          await h.click(h.dialog().locator('.picker-row', { hasText: 'Price x Volume' }).first());
          const id = await h.fm(() => fm.nodes().filter(n => n.type === 'blockInstance').pop().id);
          await h.fm((id) => fm.moveTo('#' + id, 220, 50), id);
          await h.wait(800);
        } },
      { id: 'wire', seconds: 13, captions: [{ at: 0, text: '…and the result’s unit comes through: $k.' }],
        act: async (h) => {
          await h.fm(() => { const b = fm.nodes().find(n => n.type === 'blockInstance').id; fm.connect('Gold price', '#' + b, '', 'Price'); fm.connect('Gold volume', '#' + b, '', 'Volume'); fm.connect('#' + b, 'Gold revenue', 'Revenue'); });
          await h.keys('F9');
          await h.spot(await h.node('Gold revenue'));
          await h.wait(1800);
        } },
      { id: 'flag', seconds: 7, card: { kind: 'statement', lines: ['Adding t to $?', 'Flagged.'], bits: ['t', '$', '⚠'] } },
      { id: 'excel', seconds: 6, card: { kind: 'statement', lines: ['The workbook’s UOM column', 'shows the same units.'], bits: [] } },
    ],
    learned: ['Type units on the inputs only', 'Results get their units, even through blocks', 'Mismatches are flagged'] },

  { id: 'C12', title: 'On a tablet: finger and pen', lessons: ['2.13'], device: 'tablet',
    document: { name: 'Tablet.fmide', periods: ['Period 1'], canvas: 'Canvas 1',
      nodes: [rect('p', 60, 40, 'Price\n10\n$/t'), rect('q', 60, 200, 'Quantity\n5\nt'), op('m', 330, 135, '×'), rect('r', 470, 120, 'Revenue')],
      edges: [edge('e1', 'p', 'm'), edge('e2', 'q', 'm'), edge('e3', 'm', 'r')] },
    setup: async (h) => { await h.fm(() => fm.evaluate()); const w = h.page.locator('#welcomeCard .welcome-close'); if(await w.count()) await w.click(); },
    hook: { lines: ['No mouse?', 'No problem.'], bits: ['☝', '✍', 'pinch'] },
    scenes: [
      { id: 'hold', seconds: 12, captions: [{ at: 0, text: 'Press and hold a box: its menu.' }],
        act: async (h) => { await h.hold(await h.node('Price')); await h.wait(2500); await h.tap({ x: 900, y: 650 }); } },
      { id: 'drag', seconds: 9, captions: [{ at: 0, text: 'Drag a box with a finger to move it.' }],
        act: async (h) => {
          const two = await require(require('path').join(require('../film.js').ROOT, 'tests', 'helpers', 'touch.js')).twoFingers(h.page);
          const a = await h.at(await h.node('Revenue'));
          await h.ring(a);
          await two.first(a);
          for(let i = 1; i <= 12; i++) await two.moveFirst({ x: a.x + i * 6, y: a.y + i * 10 });
          await two.up();
          await h.wait(1200);
        } },
      { id: 'edit', seconds: 10, captions: [{ at: 0, text: 'Double-tap to edit, as a double-click does.' }],
        act: async (h) => { await h.doubleTap(await h.node('Quantity')); await h.wait(1500); await h.page.keyboard.press('Escape'); await h.wait(800); } },
      { id: 'pinch', seconds: 10, captions: [{ at: 0, text: 'Pinch with two fingers to zoom.' }],
        act: async (h) => {
          const two = await require(require('path').join(require('../film.js').ROOT, 'tests', 'helpers', 'touch.js')).twoFingers(h.page);
          await h.ring({ x: 500, y: 400 }); await h.ring({ x: 700, y: 450 });
          await two.down({ x: 560, y: 420 }, { x: 640, y: 440 });
          await two.pinch({ x: 420, y: 380 }, { x: 780, y: 480 }, 12);
          await two.up();
          await h.wait(1500);
        } },
      { id: 'fit', seconds: 6, card: { kind: 'points', title: 'Made for touch', lines: ['A pen works like a finger', 'The ribbon scrolls; typing never zooms', 'Windows stay above the keyboard'] } },
    ],
    learned: ['Hold for a box’s menu', 'Double-tap to edit', 'Pinch to zoom'] },

  { id: 'C13', title: 'On a phone: your inputs, in your hand', lessons: ['2.14'], device: 'phone',
    document: { name: 'Shop.fmide', periods: ['2027', '2028', '2029', '2030'], canvas: 'Shop',
      nodes: [rect('p', 30, 20, 'Price\n12\n$'), rect('v', 30, 130, 'Volume\n80\nunits', { periodValues: [80, 95, 110, 130] }), op('m', 260, 75, '×'), rect('r', 380, 60, 'Revenue')],
      edges: [edge('e1', 'p', 'm'), edge('e2', 'v', 'm'), edge('e3', 'm', 'r')] },
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['On the train?', 'Change an input,', 'watch the result.'], bits: ['☆', '↶', '☰'] },
    scenes: [
      { id: 'inputs', seconds: 12, captions: [{ at: 0, text: 'Inputs: every input, with a slider.' }],
        act: async (h) => {
          await h.page.locator('#phoneNav').waitFor();
          await h.wait(800);
          const thumb = h.page.locator('#phonePanel .ps-thumb').first();
          const b = await thumb.boundingBox();
          await h.ring({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
          await h.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
          await h.page.mouse.down();
          await h.page.mouse.move(b.x + b.width / 2 + 80, b.y + b.height / 2, { steps: 25 });
          await h.page.mouse.up();
          await h.wait(1200);
        } },
      { id: 'watch', seconds: 10, captions: [{ at: 0, text: '☆ watch a result: how far it moved.' }],
        act: async (h) => {
          const star = h.page.locator('#phonePanel button', { hasText: '☆' }).first();
          if(await star.count()) await h.tap(star);
          await h.tap(h.page.locator('#phoneNav button', { hasText: /Watch/ }).first());
          await h.wait(2200);
        } },
      { id: 'canvas', seconds: 10, captions: [{ at: 0, text: 'Canvas: look; tap a box for its card.' }],
        act: async (h) => {
          await h.tap(h.page.locator('#phoneNav button', { hasText: /Canvas/ }).first());
          await h.wait(1200);
          await h.tap(await h.node('Revenue'));
          await h.wait(2200);
        } },
      { id: 'menu', seconds: 9, captions: [{ at: 0, text: '☰: open, save, share, fmGraph, Excel.' }],
        act: async (h) => {
          const back = h.page.locator('#phoneCardBack');
          if(await back.isVisible()) await h.tap({ x: 30, y: 120 });
          await h.tap(h.page.locator('#phoneNav button', { hasText: /More|☰/ }).first());
          await h.wait(2500);
        } },
      { id: 'real', seconds: 6, card: { kind: 'points', title: 'Good to know', lines: ['A change is a real change: undo it', '☆ watches a rectangle', 'Building stays on a bigger screen'] } },
    ],
    learned: ['Inputs first, with sliders', 'A card for any box', 'Save and share from ☰'] },
];

module.exports = { EPISODES };
