// Section G of the video course (tools/course.js): fmGraph — bars and sliders, charts, boards,
// exploring (Trace, Biggest movers, A and B), scenarios and Play, Tornado and Spider, goal seek,
// boards on templates, and fmGraph on a phone. From the manual's Part 6. Each episode opens
// fmIDE with a small Profit model and opens fmGraph from it; what a scene makes it makes with
// fmGraph's own buttons where it can, and through window.fmGraph where a window would hide the
// board, the button ringed first.
'use strict';

const ZOOM = 1.25;
const W = 150, H = 64;
const rect = (id, x, y, text, extra) => Object.assign({ id, type: 'value', x, y, w: W, h: H, text }, extra || {});
const op = (id, x, y, text) => ({ id, type: 'operator', x, y, text });
const edge = (id, from, to) => ({ id, from, to });

// Profit = Price × Quantity − Costs, three years.
const DOC = { name: 'Profit.fmide', periods: ['2027', '2028', '2029'], canvas: 'P&L',
  nodes: [rect('p', 20, 10, 'Price\n10\n$'), rect('q', 20, 100, 'Quantity\n5', { periodValues: [5, 6, 7] }), op('m', 210, 55, '×'), rect('r', 270, 40, 'Revenue'),
    rect('c', 270, 160, 'Costs\n30\n$'), op('s', 460, 105, '−'), rect('pr', 520, 90, 'Profit')],
  edges: [edge('e1', 'p', 'm'), edge('e2', 'q', 'm'), edge('e3', 'm', 'r'), edge('e4', 'r', 's'), edge('e5', 'c', 's'), edge('e6', 's', 'pr')] };

const G = (h) => h.pages.graph;
const g = (h, sel) => G(h).locator(sel).first();
const api = (h, fn, arg) => G(h).evaluate(fn, arg);
// Adds a chart and brings it into view (a new chart goes below the others, off the screen).
const addChartShown = async (h, fn) => { await api(h, fn); await G(h).locator('.widget').last().scrollIntoViewIfNeeded().catch(() => {}); await h.wait(300, G(h)); };
const spotG = async (h, sel, ms = 900) => { const l = G(h).locator(sel).filter({ visible: true }).first(); if(await l.count()){ await h.spot(l, G(h)); await h.glide(l, G(h)); } await h.wait(ms, G(h)); };
const btn = (h, text) => G(h).locator('button', { hasText: text }).filter({ visible: true }).first();
// fmGraph's Boards ▾ is a fold-out (<summary>), opened and closed by a click.
const boardsMenu = (h) => G(h).locator('summary', { hasText: /Boards/ }).first();
const spotBtn = async (h, text, ms = 900) => { const b = btn(h, text); if(await b.count()){ await h.spot(b, G(h)); await h.glide(b, G(h)); } await h.wait(ms, G(h)); };
const sliderNamed = (h, name) => api(h, (n) => { const s = fmGraph.board().sliders.find(x => x.name === n); return s ? { id: s.id, min: s.min, max: s.max } : null; }, name);
async function drag(h, name, to){
  const s = await sliderNamed(h, name);
  if(!s) return;
  await require('../film.js').dragSlider(G(h), G(h).locator('.slider-widget[data-id="' + s.id + '"]'), s, to, h.P);
}
// fmIDE's File → Open fmGraph; `ready(h)` arranges the board before the episode shows it.
const openScene = (text, ready) => ({ id: 'open', seconds: 6, captions: [{ at: 0, text: text || 'File → Open fmGraph: the model arrives.' }],
  act: async (h) => {
    await h.openWindow('openFmGraph', 'graph');
    await G(h).waitForFunction(() => window.fmGraph && fmGraph.rectangles().length > 0 && fmGraph.boards().length > 0);
    if(ready) await ready(h);
    await h.wait(800, G(h));
  } });
// A board of its own: no sliders or bars but those given.
const fresh = async (h, items) => {
  await api(h, (items) => {
    const b = fmGraph.board();
    (b.items || []).forEach(w => fmGraph.remove(w.id));
    (b.sliders || []).forEach(s => fmGraph.remove(s.id));
    (items.sliders || []).forEach(([n, o]) => fmGraph.addSlider(n, o));
    (items.bars || []).forEach(n => fmGraph.addBar(n));
    fmGraph.setSliderLook('all', 'folded');
  }, items);
};

const EPISODES = [
  { id: 'G01', title: 'Bars and sliders', lessons: ['6.1'], zoom: ZOOM, document: DOC,
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['What if the price were 12?', 'Drag, and see.'], bits: ['▮', '━●━', '+20%'] },
    scenes: [
      openScene(undefined, (h) => fresh(h, { sliders: [['Price', { min: 0, max: 20, step: 0.5 }]], bars: ['Profit'] })),
      { id: 'drag', on: 'graph', seconds: 11, captionAt: 'top', captions: [{ at: 0, text: 'A slider on Price, a bar on Profit. Drag.' }],
        act: async (h) => { await h.wait(600, G(h)); await drag(h, 'Price', 12); await h.wait(1500, G(h)); } },
      { id: 'reset', on: 'graph', seconds: 8, captionAt: 'top', captions: [{ at: 0, text: 'Reset: back to the model’s own number.' }],
        act: async (h) => { await spotBtn(h, /^Reset all$/, 600); await h.click(btn(h, /^Reset all$/), G(h)); await h.wait(1200, G(h)); } },
      { id: 'more', on: 'graph', seconds: 12, captionAt: 'top', captions: [{ at: 0, text: '+ Slider on Costs, by %: every bar it reaches moves.' }],
        act: async (h) => {
          await spotBtn(h, /\+ Slider/, 500);
          await api(h, () => { fmGraph.addSlider('Costs', { mode: 'shift', min: -50, max: 50 }); fmGraph.addBar('Revenue'); fmGraph.setSliderLook('all', 'folded'); });
          await h.wait(800, G(h));
          await drag(h, 'Costs', -40);
          await h.wait(1500, G(h));
        } },
      { id: 'never', seconds: 6, card: { kind: 'statement', lines: ['fmGraph never', 'changes your model.'], bits: [] } },
      { id: 'kinds', seconds: 5, card: { kind: 'points', title: 'Two kinds of slider', lines: ['Set the number to…', 'Change it by %'] } },
    ],
    learned: ['A slider moves an input', 'Every bar it reaches moves', 'Reset puts it back'] },

  { id: 'G02', title: 'Columns and waterfalls', lessons: ['6.2'], zoom: ZOOM, document: DOC,
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['From revenue to profit,', 'step by step.'], bits: ['▇▅▂', '+', '−', '='] },
    scenes: [
      openScene(undefined, (h) => fresh(h, { sliders: [['Price', { min: 0, max: 20, step: 0.5 }]] })),
      { id: 'columns', on: 'graph', seconds: 12, captionAt: 'top', captions: [{ at: 0, text: '+ Chart → Columns: groups stacked per year.' }],
        act: async (h) => {
          await spotBtn(h, /\+ Chart/, 500);
          await addChartShown(h, () => fmGraph.addChart({ layout: 'columns', title: 'In and out', groups: [{ name: 'In', parts: ['Revenue'] }, { name: 'Out', parts: ['Costs', 'Profit'] }], check: true }));
          await h.wait(2500, G(h));
        } },
      { id: 'flow', on: 'graph', seconds: 12, captionAt: 'top', captions: [{ at: 0, text: 'Waterfall: start, subtract, total.' }],
        act: async (h) => {
          await addChartShown(h, () => fmGraph.addChart({ layout: 'flow', title: 'Revenue to profit', period: 1, steps: [{ rect: 'Revenue', role: 'start' }, { rect: 'Costs', role: 'subtract' }, { rect: 'Profit', role: 'total' }] }));
          await h.wait(2500, G(h));
        } },
      { id: 'move', on: 'graph', seconds: 11, captionAt: 'top', captions: [{ at: 0, text: 'Move Price: both charts follow.' }],
        act: async (h) => { await drag(h, 'Price', 15); await h.wait(1500, G(h)); } },
      { id: 'check', seconds: 6, card: { kind: 'statement', lines: ['A check that the groups agree,', 'shown when they don’t.'], bits: ['✓'] } },
    ],
    learned: ['Columns stack groups per year', 'Waterfalls walk from start to total', 'Charts follow the sliders'] },

  { id: 'G03', title: 'Lines and the Free chart', lessons: ['6.2'], zoom: ZOOM, document: DOC,
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Trends over time.', 'Or any shape you like.'], bits: ['╱', '▭', '▭▭'] },
    scenes: [
      openScene(undefined, (h) => fresh(h, { sliders: [['Quantity', { mode: 'shift', min: -50, max: 50 }]] })),
      { id: 'lines', on: 'graph', seconds: 13, captionAt: 'top', captions: [{ at: 0, text: 'Lines: Revenue and Profit, year by year.' }],
        act: async (h) => { await addChartShown(h, () => fmGraph.addChart({ layout: 'lines', title: 'Trend', lines: ['Revenue', 'Profit'] })); await h.wait(1500, G(h)); await drag(h, 'Quantity', 30); await h.wait(1200, G(h)); } },
      { id: 'free', on: 'graph', seconds: 15, captionAt: 'top', captions: [{ at: 0, text: 'Free: pieces where you put them, on any column.' }],
        act: async (h) => {
          await addChartShown(h, () => fmGraph.addChart({ layout: 'free', title: 'Free', period: 1, pieces: [{ name: 'Revenue', column: 0, sits: { on: 'zero' }, parts: ['Revenue'] }, { name: 'Costs', column: 1, sits: { on: 'top', of: 0 }, minus: true, parts: ['Costs'] }, { name: 'Profit', column: 2, sits: { on: 'zero' }, parts: ['Profit'] }] }));
          await h.wait(3000, G(h));
        } },
      { id: 'tidy', seconds: 7, card: { kind: 'points', title: 'The Free chart', lines: ['Drag a piece to another column', 'Stack it on another’s top', 'Tidy, align, distribute'] } },
      { id: 'scale', seconds: 6, card: { kind: 'statement', lines: ['Every chart can share', 'one scale to compare.'], bits: ['📏'] } },
    ],
    learned: ['Lines show trends', 'The Free chart: any shape', 'Pieces snap into place'] },

  { id: 'G04', title: 'Boards: tabs, colours, scales', lessons: ['6.3'], zoom: ZOOM, document: DOC,
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['One model,', 'many boards.'], bits: ['+ Board', '🎨', '📏', '⇄'] },
    scenes: [
      openScene(undefined, (h) => fresh(h, { sliders: [['Price', { min: 0, max: 20, step: 0.5 }]], bars: ['Profit', 'Revenue'] })),
      { id: 'boards', on: 'graph', seconds: 12, captionAt: 'top', captions: [{ at: 0, text: '+ Board: a new tab. ✎ renames, ⧉ copies.' }],
        act: async (h) => { await spotBtn(h, /\+ Board/, 500); await api(h, () => { fmGraph.duplicateBoard(); fmGraph.renameBoard('Investors'); }); await h.wait(1500, G(h)); await api(h, () => fmGraph.showBoard(0)); await h.wait(800, G(h)); } },
      { id: 'colour', on: 'graph', seconds: 11, captionAt: 'top', captions: [{ at: 0, text: 'A colour belongs to a rectangle: every board.' }],
        act: async (h) => { await api(h, () => fmGraph.setColour(fmGraph.board().items[0].id, '#e11d48')); await h.wait(2500, G(h)); } },
      { id: 'scale', on: 'graph', seconds: 12, captionAt: 'top', captions: [{ at: 0, text: 'Fixed scale: bars grow against the same axis.' }],
        act: async (h) => { await api(h, () => fmGraph.setScale(fmGraph.board().items[0].id, 'current')); await h.wait(800, G(h)); await drag(h, 'Price', 16); await h.wait(1200, G(h)); } },
      { id: 'undo', seconds: 6, card: { kind: 'points', title: 'Good to know', lines: ['⠿ drag to arrange; ⇔ wide or narrow', '⇄ copy or move to another board', 'Ctrl+Z undoes a board change'] } },
    ],
    learned: ['Several boards per model', 'Colours follow the rectangle', 'Fixed or shared scales'] },

  { id: 'G05', title: 'Full screen, and board files', lessons: ['6.3'], zoom: ZOOM, document: DOC,
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Presenting?', 'One chart, the whole screen.'], bits: ['⛶', '🎚', '▶'] },
    scenes: [
      openScene(undefined, (h) => fresh(h, { sliders: [['Price', { min: 0, max: 20, step: 0.5 }]], bars: ['Profit', 'Revenue'] })),
      { id: 'show', on: 'graph', seconds: 14, captionAt: 'top', captions: [{ at: 0, text: '⛶ on a bar: it fills the screen.' }],
        act: async (h) => { const b = g(h, '.widget .full-screen-btn, .widget button[title*="full" i], button[aria-label*="full" i]'); if(await b.count()) await h.click(b, G(h)); await h.wait(3500, G(h)); } },
      { id: 'sliders', on: 'graph', seconds: 11, captionAt: 'top', captions: [{ at: 0, text: '🎚 Sliders beside it, to move live.' }],
        act: async (h) => { const s = g(h, '#showSlidersBtn'); if(await s.count()){ await h.click(s, G(h)); await h.wait(1200, G(h)); } await G(h).keyboard.press('Escape'); await h.wait(800, G(h)); } },
      { id: 'files', on: 'graph', seconds: 10, captionAt: 'top', captions: [{ at: 0, text: 'Boards ▾: export them, import them.' }],
        act: async (h) => { await h.click(boardsMenu(h), G(h)); await h.wait(2500, G(h)); await boardsMenu(h).click(); } },
      { id: 'kept', seconds: 6, card: { kind: 'statement', lines: ['Opened from fmIDE?', 'Boards are kept in its document.'], bits: ['📄'] } },
    ],
    learned: ['⛶ fills the screen', '🎚 sliders beside it', 'Boards travel as files'] },

  { id: 'G06', title: 'Trace, movers, and A against B', lessons: ['6.4'], zoom: ZOOM, document: DOC,
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Why did Profit move?', 'Ask it.'], bits: ['🔍', 'A', 'B', '⇄'] },
    scenes: [
      openScene(undefined, (h) => fresh(h, { sliders: [['Price', { min: 0, max: 20, step: 0.5 }]], bars: ['Profit'] })),
      { id: 'trace', on: 'graph', seconds: 12, captionAt: 'top', captions: [{ at: 0, text: '🔍 Trace: what reaches Profit, and how.' }],
        act: async (h) => { await api(h, () => fmGraph.trace(fmGraph.board().items[0].id)); await h.wait(3000, G(h)); await api(h, () => fmGraph.trace(null)); } },
      { id: 'pin', on: 'graph', seconds: 14, captionAt: 'top', captions: [{ at: 0, text: 'Pin as A at 12, then try 8: compared with A.' }],
        act: async (h) => {
          await drag(h, 'Price', 12); await spotBtn(h, /Pin as A/, 300); await api(h, () => fmGraph.pinA());
          await h.wait(800, G(h)); await drag(h, 'Price', 8); await h.wait(1500, G(h));
        } },
      { id: 'movers', on: 'graph', seconds: 9, captionAt: 'top', captions: [{ at: 0, text: 'Biggest movers: what changed most, anywhere.' }],
        act: async (h) => { const m = G(h).locator('summary, button', { hasText: /Biggest movers/i }).first(); if(await m.count()) await h.click(m, G(h)); await h.wait(2500, G(h)); } },
      { id: 'swap', seconds: 6, card: { kind: 'points', title: 'Good to know', lines: ['⇄ Swap trades A and the sliders', 'Unpin compares with the model again'] } },
    ],
    learned: ['Trace shows every path', 'Pin as A, then compare', 'Biggest movers, model-wide'] },

  { id: 'G07', title: 'Scenarios and Play', lessons: ['6.5'], zoom: ZOOM, document: DOC,
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Low price, high price.', 'Watch it swing.'], bits: ['▶', 'Low', 'High', '🎞'] },
    scenes: [
      openScene(undefined, (h) => fresh(h, { sliders: [['Price', { min: 0, max: 20, step: 0.5 }]], bars: ['Profit'] })),
      { id: 'save', on: 'graph', seconds: 12, captionAt: 'top', captions: [{ at: 0, text: '+ Save as scenario: Low price, High price.' }],
        act: async (h) => {
          await drag(h, 'Price', 8); await spotBtn(h, /Save as scenario/, 300); await api(h, () => fmGraph.saveScenario('Low price'));
          await drag(h, 'Price', 12); await api(h, () => fmGraph.saveScenario('High price'));
          await h.wait(1200, G(h));
        } },
      { id: 'play', on: 'graph', seconds: 14, captionAt: 'top', captions: [{ at: 0, text: '▶ Play from Low to High: a smooth swing.' }],
        act: async (h) => { await api(h, () => { fmGraph.setPlayMotion(true); fmGraph.play({ from: 'Low price', to: 'High price' }); }); await h.wait(8000, G(h)); await api(h, () => fmGraph.stopPlay()); } },
      { id: 'wf', on: 'graph', seconds: 9, captionAt: 'top', captions: [{ at: 0, text: 'A scenario waterfall: each one’s effect.' }],
        act: async (h) => { await addChartShown(h, () => fmGraph.addChart({ layout: 'scenarios', title: 'Scenarios', period: 1, outputs: ['Profit'] })); await h.wait(2500, G(h)); } },
      { id: 'gif', seconds: 6, card: { kind: 'statement', lines: ['🎞 Save the swing', 'as a GIF to share.'], bits: ['🎞'] } },
    ],
    learned: ['Save slider positions as scenarios', 'Play swings between two', 'A waterfall of scenarios'] },

  { id: 'G08', title: 'Tornado and Spider', lessons: ['6.6'], zoom: ZOOM, document: DOC,
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Which input', 'matters most?'], bits: ['🌪', '±10%', '🕷'] },
    scenes: [
      openScene(undefined, (h) => fresh(h, {})),
      { id: 'tornado', on: 'graph', seconds: 15, captionAt: 'top', captions: [{ at: 0, text: 'Tornado: each input ±10%, biggest swing first.' }],
        act: async (h) => { await spotBtn(h, /\+ Chart/, 400); await addChartShown(h, () => fmGraph.addChart({ layout: 'tornado', title: 'What drives Profit', output: 'Profit', period: 1 })); await h.wait(3000, G(h)); } },
      { id: 'spider', on: 'graph', seconds: 13, captionAt: 'top', captions: [{ at: 0, text: 'Spider: the same, as lines through the base.' }],
        act: async (h) => { await addChartShown(h, () => fmGraph.addChart({ layout: 'spider', title: 'Spider', output: 'Profit', period: 1 })); await h.wait(3000, G(h)); } },
      { id: 'edit', seconds: 7, card: { kind: 'points', title: 'Edit chart', lines: ['Choose the output and period', '% or amount, Low and High', 'Add, reorder, remove inputs'] } },
      { id: 'excel', seconds: 6, card: { kind: 'statement', lines: ['And in Excel,', 'as a live analysis.'], bits: ['📊'] } },
    ],
    learned: ['Tornado ranks the inputs', 'Spider shows the shape', 'Both go to Excel'] },

  { id: 'G09', title: 'Goal seek', lessons: ['6.7'], zoom: ZOOM, document: DOC,
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['What price', 'breaks even?'], bits: ['🎯', '= 0', 'Seek'] },
    scenes: [
      openScene(undefined, (h) => fresh(h, { sliders: [['Price', { min: 0, max: 20, step: 0.5 }]], bars: ['Profit'] })),
      { id: 'panel', on: 'graph', seconds: 13, captionAt: 'top', captions: [{ at: 0, text: 'Goal seek: Profit in 2027 to 0, by Price.' }],
        act: async (h) => { const s = G(h).locator('summary, button', { hasText: /Goal seek/i }).first(); if(await s.count()) await h.click(s, G(h)); await h.wait(2500, G(h)); } },
      { id: 'seek', on: 'graph', seconds: 15, captionAt: 'top', captions: [{ at: 0, text: 'Seek: the slider goes where Profit is 0.' }],
        act: async (h) => { await spotBtn(h, /^Seek$/, 300); await api(h, () => fmGraph.goalSeek({ rect: 'Profit', period: 1, target: 0, slider: 'Price' })); await h.wait(3000, G(h)); } },
      { id: 'answer', seconds: 7, card: { kind: 'statement', lines: ['Price 6:', '6 × 5 − 30 = 0.'], bits: ['🎯'] } },
      { id: 'range', seconds: 6, card: { kind: 'points', title: 'Good to know', lines: ['Outside the range? It widens it', 'No answer? It says between what'] } },
    ],
    learned: ['Set a result to a number', 'By moving one slider', 'Found in an instant'] },

  { id: 'G10', title: 'Boards on templates', lessons: ['6.8'], zoom: ZOOM, document: DOC,
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['A template', 'with its dashboard.'], bits: ['📈', '📚', '📎'] },
    scenes: [
      openScene(undefined, (h) => fresh(h, { sliders: [['Price', { min: 0, max: 20, step: 0.5 }]], bars: ['Profit'] })),
      { id: 'attach', on: 'graph', seconds: 14, captionAt: 'top', captions: [{ at: 0, text: 'Boards ▾ → Attach to template…' }],
        act: async (h) => { await h.click(boardsMenu(h), G(h)); await h.wait(600, G(h)); const a = G(h).locator('button, li', { hasText: /Attach to template/ }).filter({ visible: true }).first(); if(await a.count()){ await h.spot(a, G(h)); await h.glide(a, G(h)); } await h.wait(2000, G(h)); await boardsMenu(h).click(); } },
      { id: 'travel', seconds: 8, card: { kind: 'points', title: 'Then the board travels', lines: ['With every canvas from the template', 'In library packs: 📈 Try in fmGraph', 'As the Excel Dashboard'] } },
      { id: 'add', on: 'graph', seconds: 13, captionAt: 'top', captions: [{ at: 0, text: 'Boards ▾ → Add boards from templates…' }],
        act: async (h) => { await h.click(boardsMenu(h), G(h)); await h.wait(600, G(h)); const a = G(h).locator('button, li', { hasText: /from templates/ }).filter({ visible: true }).first(); if(await a.count()){ await h.spot(a, G(h)); await h.glide(a, G(h)); } await h.wait(2000, G(h)); await boardsMenu(h).click(); } },
      { id: 'name', seconds: 6, card: { kind: 'statement', lines: ['Rectangles found by name,', 'in any model.'], bits: [] } },
    ],
    learned: ['Attach a board to a template', 'It comes with every copy', 'Try it before adding'] },

  { id: 'G11', title: 'fmGraph on a phone', lessons: ['6.9'], device: 'phone',
    document: DOC,
    setup: async (h) => { await h.fm(() => { fm.evaluate(); fm.showcaseChooseForMe(); }); },
    hook: { lines: ['Sliders', 'under your thumb.'], bits: ['☝', '━●━', '↔'] },
    scenes: [
      { id: 'open', seconds: 13, captions: [{ at: 0, text: 'fmIDE on a phone: ☰ → 📈 Open fmGraph.' }],
        act: async (h) => {
          await h.page.locator('#phoneNav').waitFor();
          await h.tap(h.page.locator('#phoneNav button', { hasText: /More|☰/ }).first());
          await h.wait(800);
          const item = h.page.locator('button, li', { hasText: /Open fmGraph/ }).first();
          const [w] = await Promise.all([h.page.context().waitForEvent('page'), h.tap(item)]);
          await w.waitForLoadState(); h.pages.graph = w;
          await w.waitForFunction(() => window.fmGraph && fmGraph.boards().length > 0);
          await h.wait(1500, w);
        } },
      { id: 'dock', on: 'graph', seconds: 15, captions: [{ at: 0, text: 'The dock: grab a slider anywhere.' }],
        act: async (h) => {
          const t = G(h).locator('#sliderDock .ps-thumb').first();
          if(await t.count()){
            const b = await t.boundingBox();
            await G(h).evaluate(([x, y]) => window.__adSpot && window.__adSpot(x - 22, y - 22, 44, 44), [b.x + b.width / 2, b.y + b.height / 2]);
            const two = await require(require('path').join(require('../film.js').ROOT, 'tests', 'helpers', 'touch.js')).twoFingers(G(h));
            await two.first({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
            for(let i = 1; i <= 15; i++) await two.moveFirst({ x: b.x + b.width / 2 + i * 6, y: b.y + b.height / 2 });
            await two.up();
          }
          await h.wait(2000, G(h));
        } },
      { id: 'fine', seconds: 7, card: { kind: 'statement', lines: ['Slide your finger up', 'for finer steps.'], bits: ['×½', '×¼', '×⅒'] } },
      { id: 'mixer', seconds: 7, card: { kind: 'points', title: 'Sideways', lines: ['The mixer: faders under your thumbs', 'Move two at once', 'Hold a bar for a quick look'] } },
      { id: 'never', seconds: 5, card: { kind: 'statement', lines: ['A tick at the', 'model’s own number.'], bits: ['✓'] } },
    ],
    learned: ['The dock holds the sliders', 'Finer as you slide up', 'Sideways: the mixer'] },
];

module.exports = { EPISODES };
