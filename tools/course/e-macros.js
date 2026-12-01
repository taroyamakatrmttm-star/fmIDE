// Section E of the video course (tools/course.js): macros and scripting — recording a macro, the
// Macro Builder with a loop, macros that keep working, and scripting fmIDE and fmGraph. From the
// manual's Part 4. A script is shown typing itself on a code card, then runs for real in the app.
'use strict';

const ZOOM = 1.25;
const closeWindows = async (h) => { for(let i = 0; i < 4 && await h.page.locator('.modal-box').count(); i++){ await h.page.keyboard.press('Escape'); await h.wait(150); } };
const dialog = (h) => h.page.locator('.modal-box').last();

const EPISODES = [
  { id: 'E01', title: 'Record a macro', lessons: ['4.1'], zoom: ZOOM,
    hook: { lines: ['Did it once?', 'Let fmIDE do it again.'], bits: ['⏺', '▶', 'steps'] },
    scenes: [
      { id: 'start', seconds: 10, captions: [{ at: 0, text: 'Macros → Record Macro: name it, Start.' }],
        act: async (h) => {
          await h.command('toggleRecord');
          const box = dialog(h);
          await box.waitFor();
          const name = box.locator('input[type=text]').first();
          if(await name.count()) await h.P.fill(h.page, name, 'Two lines');
          await h.click(box.locator('button', { hasText: /Start recording/ }).first());
          await h.wait(800);
        } },
      { id: 'do', seconds: 13, captions: [{ at: 0, text: 'Work as usual: every step is recorded.' }],
        act: async (h) => { await h.addRect(['Revenue']); await h.addRect(['Costs']); await h.wait(800); } },
      { id: 'stop', seconds: 9, captions: [{ at: 0, text: 'Stop: the Macro Builder shows the steps.' }],
        act: async (h) => { await h.command('toggleRecord'); await h.wait(2200); } },
      { id: 'run', seconds: 9, captions: [{ at: 0, text: '▶ Run macro: done again, in one go.' }],
        act: async (h) => {
          const run = dialog(h).locator('button', { hasText: /Run macro/ }).first();
          if(await run.count()) await h.click(run);
          await h.wait(1200);
          await closeWindows(h);
          await h.wait(800);
        } },
      { id: 'more', seconds: 6, card: { kind: 'points', title: 'Good to know', lines: ['A macro runs as one Undo step', 'Put it on the ribbon or a key', 'Macros travel in your document'] } },
    ],
    learned: ['Record Macro, then work as usual', 'The Macro Builder shows each step', 'Run it again in one click'] },

  { id: 'E02', title: 'The Macro Builder: loops', lessons: ['4.2'], zoom: ZOOM,
    // The document carries the macro the lesson builds: Repeat 5 around Create Rectangle.
    document: { name: 'Loops.fmide', periods: ['Period 1'], canvas: 'Canvas 1', nodes: [],
      extra: { macros: [{ id: 'macFive', name: 'Five lines', description: 'A rectangle per line, 50 apart', relative: false, pinned: false, steps: [
        { id: 'st1', kind: 'repeat', count: '5', var: 'i', children: [
          { id: 'st2', kind: 'action', action: 'createRect', args: { name: 'Line ${i}', x: '40 + $i*20', y: '$i*50 - 40' } }] }] }] } },
    hook: { lines: ['Five lines?', 'Fifty?', 'One loop.'], bits: ['+ Repeat', '$i', '$i*50'] },
    scenes: [
      { id: 'open', seconds: 10, captions: [{ at: 0, text: 'Macro Builder: macros, steps, settings.' }],
        act: async (h) => {
          await h.command('openMacros');
          const box = dialog(h); await box.waitFor();
          const m = box.locator('button, li, div', { hasText: /^Five lines/ }).last();
          if(await m.count()) await h.click(m);
          await h.wait(1500);
        } },
      { id: 'steps', seconds: 13, captions: [{ at: 0, text: 'Repeat 5 times: Create Rectangle “Line ${i}”.' }],
        act: async (h) => {
          const box = dialog(h);
          for(const t of [/Repeat/, /createRect|Create Rectangle/]){ const st = box.locator('*', { hasText: t }).last(); if(await st.count()){ await h.click(st); await h.wait(1500); } }
          await h.wait(1000);
        } },
      { id: 'run', seconds: 11, captions: [{ at: 0, text: '▶ Run: Line 1 … Line 5, one Undo step.' }],
        act: async (h) => {
          const run = dialog(h).locator('button', { hasText: /Run macro/ }).first();
          if(await run.count()) await h.click(run); else await h.fm(() => fm.runMacro('Five lines'));
          await h.wait(800);
          await closeWindows(h);
          await h.wait(1800);
        } },
      { id: 'kinds', seconds: 8, card: { kind: 'points', title: 'Steps', lines: ['+ Action, + Group, + Comment', '+ Repeat ($i), + For each ($item)', '+ Set var: numbers and expressions'] } },
      { id: 'debug', seconds: 6, card: { kind: 'statement', lines: ['Step through it,', 'watching every variable.'], bits: ['▶|', '$i = 3'] } },
    ],
    learned: ['Repeat runs steps n times', '$i counts 1, 2, 3…', 'Step through to check it'] },

  { id: 'E03', title: 'Macros that keep working', lessons: ['4.3'], zoom: ZOOM,
    document: { name: 'Refs.fmide', periods: ['Period 1'], canvas: 'Canvas 1', nodes: [{ id: 'p', type: 'value', x: 30, y: 30, w: 150, h: 64, text: 'Price\n10' }, { id: 'p2', type: 'value', x: 30, y: 150, w: 150, h: 64, text: 'Price\n12' }] },
    hook: { lines: ['Renamed a box?', 'The macro still finds it.'], bits: ['#n12', '@sel', '$r1', '#c3'] },
    scenes: [
      { id: 'copyref', seconds: 15, captions: [{ at: 0, text: 'Copy Reference: how a step should name it.' }],
        act: async (h) => {
          await h.click(await h.node('Price'), h.page, { spot: false });
          await h.command('copyReference');
          await h.wait(2000);
        } },
      { id: 'ids', seconds: 9, captions: [{ at: 0, text: 'Two named Price? The id, #n…, is used.' }],
        act: async (h) => { await h.spot(h.page.locator('#canvas .node').nth(0)); await h.wait(1200); await h.spot(h.page.locator('#canvas .node').nth(1)); await h.wait(1500); } },
      { id: 'refs', seconds: 9, card: { kind: 'points', title: 'References', lines: ['Name, or #id when it’s not unique', '@sel: what was selected', '$r1, $c1, $t1: what earlier steps made'] } },
      { id: 'tabs', seconds: 8, card: { kind: 'statement', lines: ['A canvas tab’s tooltip', 'shows its id: #c3.'], bits: ['#c1', '#c2', '#c3'] } },
      { id: 'saved', seconds: 6, card: { kind: 'statement', lines: ['Insert Template saves $t1.', 'Later steps use it.'], bits: [] } },
    ],
    learned: ['Copy Reference gives the right name', 'Ids when names repeat', 'Variables for what steps made'] },

  { id: 'E04', title: 'Script fmIDE with window.fm', lessons: ['4.4'], zoom: ZOOM,
    hook: { lines: ['Build a model', 'from code.'], bits: ['fm.', 'createRect', 'connect', '()'] },
    scenes: [
      { id: 'code', seconds: 17, card: { kind: 'code', title: 'Console (F12)', lines: [
        "fm.createRect({ x: 30, y: 30, name: 'Price', value: '10' });",
        "fm.createRect({ x: 30, y: 150, name: 'Quantity', value: '5' });",
        "fm.createRect({ x: 420, y: 90, name: 'Revenue' });",
        "const m = fm.createOperator({ x: 270, y: 105, op: '×' });",
        "fm.connect('Price', '#' + m);",
        "fm.connect('Quantity', '#' + m);",
        "fm.connect('#' + m, 'Revenue');",
        "fm.getValue('Revenue');   // 50"] } },
      { id: 'run', seconds: 14, captions: [{ at: 0, text: 'Every command is an action: fm.<name>(…).' }],
        act: async (h) => {
          const steps = [
            () => fm.createRect({ x: 30, y: 30, name: 'Price', value: '10' }),
            () => fm.createRect({ x: 30, y: 150, name: 'Quantity', value: '5' }),
            () => fm.createRect({ x: 420, y: 90, name: 'Revenue' }),
          ];
          for(const s of steps){ await h.page.evaluate(s); await h.wait(500); }
          await h.page.evaluate(() => { const m = fm.createOperator({ x: 270, y: 105, op: '×' }); fm.connect('Price', '#' + m); fm.connect('Quantity', '#' + m); fm.connect('#' + m, 'Revenue'); fm.evaluate(); });
          await h.spot(await h.node('Revenue'));
          await h.wait(1500);
        } },
      { id: 'api', seconds: 10, card: { kind: 'points', title: 'window.fm', lines: ['fm.actions(): the whole list', 'Each call is one Undo step', 'fm.batch(fn): all or nothing'] } },
      { id: 'docs', seconds: 6, card: { kind: 'statement', lines: ['Every action, documented:', 'the automation API.'], bits: [] } },
    ],
    learned: ['window.fm drives fmIDE', 'Each command is an action', 'Batch for all-or-nothing'] },

  { id: 'E05', title: 'Script fmGraph with window.fmGraph', lessons: ['4.5'], zoom: ZOOM,
    document: { name: 'Shop.fmide', periods: ['2027', '2028', '2029', '2030'], canvas: 'Shop',
      nodes: [{ id: 'p', type: 'value', x: 30, y: 20, w: 150, h: 64, text: 'Price\n12\n$' }, { id: 'v', type: 'value', x: 30, y: 140, w: 150, h: 64, text: 'Volume\n80', periodValues: [80, 95, 110, 130] },
        { id: 'm', type: 'operator', x: 270, y: 95, text: '×' }, { id: 'r', type: 'value', x: 400, y: 80, w: 150, h: 64, text: 'Revenue' }],
      edges: [{ id: 'e1', from: 'p', to: 'm' }, { id: 'e2', from: 'v', to: 'm' }, { id: 'e3', from: 'm', to: 'r' }] },
    hook: { lines: ['Sliders and bars,', 'from code too.'], bits: ['fmGraph.', 'addBar', 'addSlider'] },
    scenes: [
      { id: 'open', seconds: 8, captions: [{ at: 0, text: 'Open fmGraph with the model.' }],
        act: async (h) => {
          await h.openWindow('openFmGraph', 'graph');
          await h.pages.graph.waitForFunction(() => window.fmGraph && fmGraph.rectangles().length > 0 && fmGraph.boards().length > 0);
          // An empty board, so the script builds it from nothing.
          await h.pages.graph.evaluate(() => { const b = fmGraph.board(); (b.items || []).forEach(w => fmGraph.remove(w.id)); (b.sliders || []).forEach(x => fmGraph.remove(x.id)); });
        } },
      { id: 'code', seconds: 13, card: { kind: 'code', title: 'Console (F12), in fmGraph', lines: [
        "fmGraph.addBar('Revenue');",
        "const s = fmGraph.addSlider('Price', { min: 6, max: 18 });",
        "fmGraph.setSlider(s, 16);",
        "fmGraph.value('Revenue', 1);   // 1280"] } },
      { id: 'run', on: 'graph', seconds: 15, captionAt: 'top', captions: [{ at: 0, text: 'A bar and a slider, made by a script.' }],
        act: async (h) => {
          const g = h.pages.graph;
          await g.evaluate(() => { fmGraph.addBar('Revenue'); window.__s = fmGraph.addSlider('Price', { min: 6, max: 18 }); });
          await h.wait(1500, g);
          await g.evaluate(() => fmGraph.setSlider(window.__s, 16));
          await h.wait(2500, g);
        } },
      { id: 'api', seconds: 11, card: { kind: 'points', title: 'window.fmGraph', lines: ['Bars, charts, sliders, boards', 'Scenarios, goal seek, values', 'It never changes the model'] } },
    ],
    learned: ['window.fmGraph drives fmGraph', 'Boards built from code', 'Read any value back'] },
];

module.exports = { EPISODES };
