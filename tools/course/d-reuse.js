// Section D of the video course (tools/course.js): reusing your work — templates and their
// versions, system templates, recipes, functions (writing one, using it on the canvas, new
// versions, functions that call functions, sharing them), library packs and the community
// library. From the manual's Part 3, whose steps and numbers they follow. Filmed at 125%.
'use strict';

const ZOOM = 1.25;
const W = 150, H = 64;
const rect = (id, x, y, text, extra) => Object.assign({ id, type: 'value', x, y, w: W, h: H, text }, extra || {});
const op = (id, x, y, text) => ({ id, type: 'operator', x, y, text });
const edge = (id, from, to) => ({ id, from, to });

// Revenue = Price × Quantity (lesson 2.1), on a canvas named Revenue.
const REVENUE = { name: 'Revenue',
  nodes: [rect('p', 30, 20, 'Price\n10\n$/t'), rect('q', 30, 150, 'Quantity\n5\nt'), op('m', 260, 95, '×'), rect('r', 380, 80, 'Revenue')],
  edges: [edge('e1', 'p', 'm'), edge('e2', 'q', 'm'), edge('e3', 'm', 'r')] };

const dialog = (h) => h.dialog();
const button = (h, text, scope) => (scope || dialog(h)).locator('button:visible', { hasText: text }).first();
// The Templates window, and a template in its list.
async function openTemplates(h){ await h.command('openTemplates'); await dialog(h).waitFor(); await h.wait(400); }
const templateRow = (h, name) => dialog(h).locator('.template-list button, .template-list [role=button], .template-item', { hasText: name }).first();
// Saves the canvas shown as a template, through the window (used before an episode is filmed too).
async function saveCanvasTemplate(h, name, film = false){
  const click = film ? (l) => h.click(l) : (l) => l.click();
  await openTemplates(h);
  await click(button(h, /Save Canvas as Template/));
  const form = h.page.locator('.modal-box.template-form');
  await form.waitFor();
  if(film) await h.P.fill(h.page, form.locator('.template-form-name'), name); else await form.locator('.template-form-name').fill(name);
  await click(form.locator('button.primary'));
  await h.wait(400);
}
async function closeWindows(h){ for(let i = 0; i < 4 && await h.page.locator('.modal-box').count(); i++){ await h.page.keyboard.press('Escape'); await h.wait(150); } }

const EPISODES = [
  { id: 'D01', title: 'Templates: build it once', lessons: ['3.1'], zoom: ZOOM,
    document: { name: 'Regions.fmide', periods: ['Period 1'], canvases: [REVENUE] },
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Same calculation,', 'ten regions?', 'Save it once.'], bits: ['MODULE v1', '📚', 'North', 'South'] },
    scenes: [
      { id: 'save', seconds: 13, captions: [{ at: 0, text: 'File → Templates → Save Canvas as Template.' }],
        act: async (h) => { await saveCanvasTemplate(h, 'Revenue', true); await h.wait(800); } },
      { id: 'list', seconds: 8, captions: [{ at: 0, text: 'In the list: MODULE v1, with what it holds.' }],
        act: async (h) => { const r = templateRow(h, 'Revenue'); if(await r.count()) await h.click(r); await h.wait(2000); } },
      { id: 'add', seconds: 11, captions: [{ at: 0, text: 'Add to new canvas: the same model, ready to change.' }],
        act: async (h) => {
          const b = button(h, /Add to new canvas/);
          if(await b.count()) await h.click(b); else { await closeWindows(h); await h.fm(() => fm.insertTemplate({ template: 'Revenue', mode: 'newCanvas' })); }
          await closeWindows(h);
          await h.fm(() => fm.renameCanvas('@current', 'Region North'));
          await h.keys('F9');
          await h.wait(1200);
        } },
      { id: 'current', seconds: 9, captions: [{ at: 0, text: 'Or Add to current canvas: its boxes, here.' }],
        act: async (h) => {
          await h.fm(() => fm.addCanvas('Region South'));
          await openTemplates(h);
          const r = templateRow(h, 'Revenue'); if(await r.count()) await h.click(r);
          const b = button(h, /Add to current canvas/);
          if(await b.count()) await h.click(b); else await h.fm(() => fm.insertTemplate({ template: 'Revenue', mode: 'here' }));
          await closeWindows(h); await h.wait(1000);
        } },
      { id: 'travel', seconds: 6, card: { kind: 'points', title: 'Good to know', lines: ['Templates travel inside your document', 'Search the list; Enter adds one', 'Export and import them as a file'] } },
    ],
    learned: ['Save Canvas as Template', 'Add to new canvas, as often as you like', 'A canvas remembers its template'] },

  { id: 'D02', title: 'Template versions: update everywhere', lessons: ['3.2'], zoom: ZOOM,
    document: { name: 'Regions.fmide', periods: ['Period 1'], canvases: [REVENUE] },
    setup: async (h) => {
      await saveCanvasTemplate(h, 'Revenue');
      await closeWindows(h);
      await h.fm(() => { fm.insertTemplate({ template: 'Revenue', mode: 'newCanvas' }); fm.renameCanvas('@current', 'Region North'); fm.switchCanvas('Revenue'); fm.evaluate(); });
    },
    hook: { lines: ['Fixed the template?', 'Every copy can follow.'], bits: ['v1', 'v2', '⬆', 'adds tax'] },
    scenes: [
      { id: 'change', seconds: 12, captions: [{ at: 0, text: 'Improve the original: add a tax line.' }],
        act: async (h) => {
          await h.fm(() => { fm.createRect({ x: 30, y: 270, name: 'Tax rate', value: '0.1' }); const m = fm.createOperator({ x: 260, y: 230, op: '×' }); fm.createRect({ x: 380, y: 215, name: 'Tax' }); fm.connect('Revenue', '#' + m); fm.connect('Tax rate', '#' + m); fm.connect('#' + m, 'Tax'); fm.evaluate(); });
          await h.spot(await h.node('Tax'));
          await h.wait(1500);
        } },
      { id: 'version', seconds: 12, captions: [{ at: 0, text: 'Templates → Save as new version: v2.' }],
        act: async (h) => {
          await openTemplates(h);
          const r = templateRow(h, 'Revenue'); if(await r.count()) await h.click(r);
          await h.click(button(h, /new version/));
          const form = h.page.locator('.modal-box').last();
          const note = form.locator('.template-form-note');
          if(await note.count()) await h.P.fill(h.page, note, 'adds tax');
          await h.click(form.locator('button.primary').last());
          await h.wait(600);
          await closeWindows(h);
        } },
      { id: 'update', seconds: 13, captions: [{ at: 0, text: 'Region North shows ⬆: Update this canvas…' }],
        act: async (h) => {
          await h.fm(() => fm.switchCanvas('Region North'));
          await h.wait(800);
          await h.click(h.page.locator('button', { hasText: /Update this canvas/ }).first());
          await h.wait(800);
          await h.click(h.page.locator('.modal-box').last().locator('button.primary').last());
          await h.keys('F9');
          await h.wait(1200);
        } },
      { id: 'tab', seconds: 5, card: { kind: 'statement', lines: ['The tab shows ⬆', 'until you update.'], bits: ['⬆'] } },
      { id: 'kept', seconds: 5, card: { kind: 'statement', lines: ['Your typed inputs are kept.', 'The rest is the new version.'], bits: [] } },
    ],
    learned: ['Save as new version: v2, v3…', 'Copies show ⬆ when one is newer', 'Update keeps your inputs'] },

  { id: 'D03', title: 'System templates: a whole starter model', lessons: ['3.3'], zoom: ZOOM,
    document: { name: 'Starter.fmide', periods: ['Period 1'], canvases: [REVENUE, { name: 'Costs', nodes: [rect('c', 30, 40, 'Costs\n30\n$')] }] },
    hook: { lines: ['Every new model', 'starts the same way?'], bits: ['SYSTEM', 'Add', 'Replace', '🧹'] },
    scenes: [
      { id: 'save', seconds: 13, captions: [{ at: 0, text: 'Save System as Template: every canvas at once.' }],
        act: async (h) => {
          await openTemplates(h);
          await h.click(button(h, /Save System as Template/));
          const form = h.page.locator('.modal-box').last();
          await h.P.fill(h.page, form.locator('input[type=text]').first(), 'Starter model');
          await h.click(form.locator('button.primary').last());
          await h.wait(800);
        } },
      { id: 'use', seconds: 11, captions: [{ at: 0, text: 'Add System beside yours, or Replace System.' }],
        act: async (h) => {
          const r = templateRow(h, 'Starter model'); if(await r.count()) await h.click(r);
          await h.wait(600);
          for(const t of [/Add System/, /Replace System/]){ const b = button(h, t); if(await b.count()){ await h.spot(b); await h.glide(b); await h.wait(900); } }
        } },
      { id: 'tidy', seconds: 10, captions: [{ at: 0, text: '🧹 Remove old versions keeps your list tidy.' }],
        act: async (h) => { const b = button(h, /Remove older versions|Remove old versions/); if(await b.count()){ await h.spot(b); await h.glide(b); } await h.wait(1800); await closeWindows(h); } },
      { id: 'share', seconds: 7, card: { kind: 'points', title: 'Good to know', lines: ['Templates travel in your documents', '⇩ Export, ⇧ Import Templates'] } },
      { id: 'kinds', seconds: 6, card: { kind: 'points', title: 'Three kinds of template', lines: ['MODULE: one canvas', 'SYSTEM: the whole model', 'RECIPE: templates made of templates'] } },
    ],
    learned: ['A system template holds every canvas', 'Add beside yours, or replace', 'Tidy old versions in one click'] },

  { id: 'D04', title: 'Recipes: models from parts', lessons: ['3.4'], zoom: ZOOM,
    document: { name: 'Parts.fmide', periods: ['Period 1'], canvases: [
      { name: 'Sales', nodes: [rect('sp', 30, 20, 'Price\n10\n$'), rect('su', 30, 150, 'Units\n100'), op('sm', 260, 95, '×'), rect('sr', 380, 80, 'Revenue')], edges: [edge('s1', 'sp', 'sm'), edge('s2', 'su', 'sm'), edge('s3', 'sm', 'sr')] },
      { name: 'Profit', nodes: [rect('pc', 30, 150, 'Costs\n-600\n$'), op('pa', 260, 95, '+'), rect('pp', 380, 80, 'Profit')], edges: [edge('p1', 'pc', 'pa'), edge('p2', 'pa', 'pp')] }] },
    setup: async (h) => {
      await h.fm(() => { fm.switchCanvas('Sales'); fm.addPlug('Revenue', 'Revenue'); fm.switchCanvas('Profit'); fm.setSocket('#pa', 'Revenue'); });
      await h.fm(() => fm.switchCanvas('Sales')); await saveCanvasTemplate(h, 'Sales'); await closeWindows(h);
      await h.fm(() => fm.switchCanvas('Profit')); await saveCanvasTemplate(h, 'Profit'); await closeWindows(h);
      await h.fm(() => { fm.saveRecipe({ name: 'Small P&L', parts: ['Sales', 'Profit'] }); fm.clearAll(); });
    },
    hook: { lines: ['Sales + Profit =', 'a P&L, in one click.'], bits: ['RECIPE', '🔌', '⚡', 'Build'] },
    scenes: [
      { id: 'recipe', seconds: 12, captions: [{ at: 0, text: 'A recipe lists templates: Sales, then Profit.' }],
        act: async (h) => { await openTemplates(h); const r = templateRow(h, 'Small P&L'); if(await r.count()) await h.click(r); await h.wait(2500); } },
      { id: 'build', seconds: 11, captions: [{ at: 0, text: 'Build: a canvas per part, wired by plugs.' }],
        act: async (h) => {
          const b = button(h, /Build/);
          if(await b.count()) await h.click(b); else { await closeWindows(h); await h.fm(() => fm.insertTemplate({ template: 'Small P&L', mode: 'add' })); }
          await closeWindows(h);
          await h.wait(1000);
        } },
      { id: 'result', seconds: 10, captions: [{ at: 0, text: 'Profit: 1000 − 600 = 400.' }],
        act: async (h) => { await h.fm(() => fm.switchCanvas('Profit')); await h.keys('F9'); await h.spot(await h.node('Profit')); await h.wait(1800); } },
      { id: 'parts', seconds: 8, captions: [{ at: 0, text: 'Sales carries a plug: 🔌 Revenue.' }],
        act: async (h) => { await h.fm(() => fm.switchCanvas('Sales')); await h.wait(500); await h.spot(await h.node('Revenue')); await h.wait(2500); } },
      { id: 'why', seconds: 6, card: { kind: 'statement', lines: ['Plugs and sockets', 'join the parts.'], bits: ['🔌', '⚡'] } },
    ],
    learned: ['A recipe is a list of templates', 'Build adds a canvas per part', 'Plugs wire the parts together'] },

  { id: 'D05', title: 'Your first function', lessons: ['3.5'], zoom: ZOOM,
    hook: { lines: ['A formula you use', 'everywhere?', 'Make it a function.'], bits: ['ƒ', 'Margin(', ')', 'v1'] },
    scenes: [
      { id: 'new', seconds: 15, captions: [{ at: 0, text: 'File → Functions → New: one line, like Excel.' }],
        act: async (h) => {
          await h.command('openFunctions');
          await h.click(button(h, /New Function/));
          const t = h.page.locator('.fn-editor-text');
          await t.waitFor();
          await h.click(t, h.page, { spot: false });
          await h.type('Margin(Revenue, Cost) = (Revenue - Cost) / Revenue');
          await h.wait(800);
        } },
      { id: 'mistake', seconds: 10, captions: [{ at: 0, text: 'A mistake? It points to it, and won’t save.' }],
        act: async (h) => {
          await h.page.keyboard.press('End');
          for(let i = 0; i < 10; i++) await h.page.keyboard.press('ArrowLeft');
          await h.page.keyboard.press('Backspace');
          await h.wait(1800);
          await h.type(')');
          await h.wait(800);
        } },
      { id: 'save', seconds: 8, captions: [{ at: 0, text: 'Save: Margin, version 1.' }],
        act: async (h) => { await h.click(h.page.locator('.fn-editor-save')); await h.wait(1500); } },
      { id: 'list', seconds: 7, captions: [{ at: 0, text: 'In the list: Margin v1, with its inputs.' }],
        act: async (h) => { const r = h.page.locator('.modal-box').last().locator('button, li', { hasText: 'Margin' }).first(); if(await r.count()) await h.spot(r); await h.wait(2500); } },
      { id: 'what', seconds: 7, card: { kind: 'points', title: 'A formula can hold', lines: ['+ − × ÷ ^, brackets, comparisons', 'MIN, MAX, IF, ROUND, CHOOSE…', 'Your other functions'] } },
    ],
    learned: ['A function is one line', 'Mistakes are pointed out', 'Saved with a version: v1'] },

  { id: 'D06', title: 'A function on the canvas', lessons: ['3.6'], zoom: ZOOM,
    document: { name: 'Margin.fmide', periods: ['Period 1'], canvas: 'Canvas 1', nodes: [rect('r', 30, 20, 'Revenue\n300'), rect('c', 30, 150, 'Cost\n200'), rect('m', 440, 80, 'Margin %')] },
    setup: async (h) => { await h.fm(() => fm.saveFunction({ text: 'Margin(Revenue, Cost) = (Revenue - Cost) / Revenue' })); },
    hook: { lines: ['Your function,', 'one teal box.'], bits: ['ƒ', 'Margin v1', '0.33'] },
    scenes: [
      { id: 'insert', seconds: 12, captions: [{ at: 0, text: 'Insert Function…: search, pick Margin.' }],
        act: async (h) => {
          await h.command('insertFunction');
          const box = h.page.locator('.modal-box').last();
          await h.type('Marg');
          await h.wait(600);
          await h.click(box.locator('.function-picker-ok'));
          await h.wait(500);
          const id = await h.fm(() => fm.nodes().filter(n => n.type === 'function').pop().id);
          await h.fm((id) => fm.moveTo('#' + id, 230, 60), id);
          await h.wait(500);
        } },
      { id: 'wire', seconds: 12, captions: [{ at: 0, text: 'Inputs by name. Drop on the box: the next free one.' }],
        act: async (h) => {
          const f = h.page.locator('#canvas .node.functionNode').first();
          await h.P.drag(h.page, await h.node('Revenue'), f, 'right');
          await h.P.drag(h.page, await h.node('Cost'), f, 'right');
          await h.P.drag(h.page, f, await h.node('Margin %'), 'right');
          await h.page.keyboard.press('Escape');
          await h.keys('F9');
          await h.spot(await h.node('Margin %'));
          await h.wait(1000);
        } },
      { id: 'result', seconds: 7, captions: [{ at: 0, text: 'Margin %: (300 − 200) ÷ 300 = 0.33.' }],
        act: async (h) => { await h.wait(2500); } },
      { id: 'definition', seconds: 10, captions: [{ at: 0, text: 'Double-click the box: its definition.' }],
        act: async (h) => { const f = h.page.locator('#canvas .node.functionNode').first(); await h.glide(f); await f.dblclick(); await h.wait(2800); await closeWindows(h); } },
      { id: 'excel', seconds: 6, card: { kind: 'statement', lines: ['In Excel: written out in full,', 'no macros, no LAMBDA.'], bits: [] } },
    ],
    learned: ['Insert Function puts it on the canvas', 'Inputs are filled by name', 'Excel gets the formula in full'] },

  { id: 'D07', title: 'Function versions', lessons: ['3.7'], zoom: ZOOM,
    document: { name: 'Margin.fmide', periods: ['Period 1'], canvas: 'Canvas 1', nodes: [rect('r', 30, 20, 'Revenue\n300'), rect('c', 30, 150, 'Cost\n200'), rect('m', 440, 80, 'Margin %')] },
    setup: async (h) => {
      await h.fm(() => {
        fm.saveFunction({ text: 'Margin(Revenue, Cost) = (Revenue - Cost) / Revenue' });
        const f = fm.insertFunction({ function: 'Margin', x: 230, y: 60 });
        const id = Array.isArray(f) ? f[0] : f;
        fm.connect('Revenue', '#' + id, '', 'Revenue'); fm.connect('Cost', '#' + id, '', 'Cost'); fm.connect('#' + id, 'Margin %');
        fm.evaluate();
      });
    },
    hook: { lines: ['Changed the formula?', 'Old models keep working.'], bits: ['v1', 'v2', '⬆', 'ROUND'] },
    scenes: [
      { id: 'edit', seconds: 19, captions: [{ at: 0, text: 'Edit as new version: round to 2 decimals.' }],
        act: async (h) => {
          await h.command('openFunctions');
          const row = h.page.locator('.modal-box').last().locator('button, li', { hasText: 'Margin' }).first();
          if(await row.count()) await h.click(row);
          await h.click(button(h, /Edit as new version/));
          const t = h.page.locator('.fn-editor-text');
          await t.waitFor();
          await t.fill('Margin(Revenue, Cost) = ROUND((Revenue - Cost) / Revenue, 2)');
          await h.wait(1000);
          await h.click(h.page.locator('.fn-editor-save'));
          await h.wait(500);
          await closeWindows(h);
          // v2, as the window saves it (saved through window.fm if the window didn't).
          await h.fm(() => { const f = fm.listFunctions().find(x => x.name === 'Margin'); if(f && f.latest < 2) fm.saveFunction({ text: 'Margin(Revenue, Cost) = ROUND((Revenue - Cost) / Revenue, 2)', newVersionOf: 'Margin' }); fm.evaluate(); });
        } },
      { id: 'update', seconds: 15, captions: [{ at: 0, text: 'The box shows ⬆: Update to v2.' }],
        act: async (h) => {
          const f = h.page.locator('#canvas .node.functionNode').first();
          const up = f.locator('.fn-update-btn:visible');
          if(await up.count()){ await h.click(up); await h.wait(500); }
          const item = h.page.locator('button, li, .menu-item', { hasText: /Update to v2/ }).first();
          if(await item.count()) await h.click(item); else await h.fm(() => { const id = fm.nodes().find(n => n.type === 'function').id; fm.updateFunctionNode('#' + id); });
          await h.keys('F9');
          await h.spot(await h.node('Margin %'));
          await h.wait(1200);
        } },
      { id: 'kept', seconds: 6, card: { kind: 'statement', lines: ['v1 is kept,', 'marked as an older version.'], bits: ['v1', 'v2'] } },
      { id: 'choices', seconds: 7, card: { kind: 'points', title: 'Or', lines: ['Not now: ask again for a newer one', 'Update every use…: all at once', 'Change function or version…'] } },
    ],
    learned: ['Edit as new version keeps v1', '⬆ marks boxes with a newer one', 'Arrows follow inputs by name'] },

  { id: 'D08', title: 'Functions that call functions', lessons: ['3.8'], zoom: ZOOM,
    document: { name: 'Margin.fmide', periods: ['Period 1'], canvas: 'Canvas 1', nodes: [rect('r', 30, 20, 'Revenue\n300'), rect('c', 30, 150, 'Cost\n200'), rect('m', 440, 80, 'Margin in %')] },
    setup: async (h) => { await h.fm(() => { fm.saveFunction({ text: 'Margin(Revenue, Cost) = ROUND((Revenue - Cost) / Revenue, 2)' }); }); },
    hook: { lines: ['Build on', 'what you built.'], bits: ['ƒ', 'Margin(…) * 100', 'v1'] },
    scenes: [
      { id: 'write', seconds: 18, captions: [{ at: 0, text: 'MarginPct calls Margin, tied to one version.' }],
        act: async (h) => {
          await h.command('openFunctions');
          await h.click(button(h, /New Function/));
          const t = h.page.locator('.fn-editor-text');
          await t.waitFor();
          await h.click(t, h.page, { spot: false });
          await h.type('MarginPct(Revenue, Cost) = Margin(Revenue, Cost) * 100');
          await h.wait(1200);
          await h.click(h.page.locator('.fn-editor-save'));
          await closeWindows(h);
        } },
      { id: 'use', seconds: 17, captions: [{ at: 0, text: 'On the canvas: 0.33 × 100 = 33.' }],
        act: async (h) => {
          await h.fm(() => {
            const f = fm.insertFunction({ function: 'MarginPct', x: 230, y: 60 });
            const id = Array.isArray(f) ? f[0] : f;
            fm.connect('Revenue', '#' + id, '', 'Revenue'); fm.connect('Cost', '#' + id, '', 'Cost'); fm.connect('#' + id, 'Margin in %');
          });
          await h.keys('F9');
          await h.spot(await h.node('Margin in %'));
          await h.wait(1500);
        } },
      { id: 'pinned', seconds: 5, card: { kind: 'statement', lines: ['Margin v2 →', 'MarginPct v1 keeps it.'], bits: ['📌'] } },
      { id: 'safe', seconds: 7, card: { kind: 'statement', lines: ['A new Margin never changes', 'MarginPct by surprise.'], bits: [] } },
    ],
    learned: ['Functions can call functions', 'Each call is tied to one version', 'Update on purpose, never by surprise'] },

  { id: 'D09', title: 'Share your functions', lessons: ['3.9'], zoom: ZOOM,
    setup: async (h) => { await h.fm(() => { fm.saveFunction({ text: 'Margin(Revenue, Cost) = (Revenue - Cost) / Revenue' }); fm.saveFunction({ text: 'MarginPct(Revenue, Cost) = Margin(Revenue, Cost) * 100' }); }); },
    hook: { lines: ['Your functions,', 'on your colleague’s computer.'], bits: ['⇩', '⇧', '.json', 'ƒ'] },
    scenes: [
      { id: 'list', seconds: 13, captions: [{ at: 0, text: 'File → Functions: your library, every version.' }],
        act: async (h) => { await h.command('openFunctions'); await h.wait(2500); } },
      { id: 'export', seconds: 14, captions: [{ at: 0, text: '⇩ Export Functions: tick them, save one file.' }],
        act: async (h) => {
          await h.click(button(h, /Export Functions/));
          await h.wait(1500);
          const ok = h.page.locator('.modal-box').last().locator('button.primary').last();
          const [dl] = await Promise.all([h.page.waitForEvent('download', { timeout: 4000 }).catch(() => null), ok.count().then(n => n ? h.click(ok) : null)]);
          if(dl) await dl.path().catch(() => null);
          await h.wait(800);
        } },
      { id: 'import', seconds: 11, captions: [{ at: 0, text: '⇧ Import Functions on the other computer.' }],
        act: async (h) => { await closeWindows(h); await h.command('openFunctions'); const b = button(h, /Import Functions/); await h.spot(b); await h.glide(b); await h.wait(1800); await closeWindows(h); } },
      { id: 'rules', seconds: 9, card: { kind: 'points', title: 'Safe to share', lines: ['Nothing of yours is replaced', 'A taken number: added as the next', 'Formulas are read, never run'] } },
    ],
    learned: ['Export Functions: one file', 'Import adds, never replaces', 'What they call comes along'] },

  { id: 'D10', title: 'Library packs: a kit in one file', lessons: ['3.10'], zoom: ZOOM,
    document: { name: 'Kit.fmide', periods: ['Period 1'], canvases: [REVENUE] },
    setup: async (h) => { await saveCanvasTemplate(h, 'Revenue'); await closeWindows(h); await h.fm(() => fm.saveFunction({ text: 'Margin(Revenue, Cost) = (Revenue - Cost) / Revenue' })); },
    hook: { lines: ['Templates, recipes, functions:', 'one file to share.'], bits: ['📦', 'CC BY 4.0', 'kit'] },
    scenes: [
      { id: 'save', seconds: 17, captions: [{ at: 0, text: 'Save as Library Pack…: a title, your name, tags.' }],
        act: async (h) => {
          await h.command('saveLibraryPack');
          const box = h.page.locator('.modal-box').last();
          const inputs = box.locator('input[type=text]');
          if(await inputs.count() >= 2){ await h.P.fill(h.page, inputs.nth(0), 'Revenue kit'); await h.P.fill(h.page, inputs.nth(1), 'Your name'); }
          await h.wait(1500);
        } },
      { id: 'tick', seconds: 11, captions: [{ at: 0, text: 'Tick what goes in; what it needs comes along.' }],
        act: async (h) => {
          // Everything starts ticked: the ticks are shown, then the window is closed with Cancel.
          const box = h.page.locator('.modal-box').last();
          const ticks = box.locator('input[type=checkbox]');
          const n = Math.min(2, await ticks.count());
          for(let i = 0; i < n; i++){ await h.spot(ticks.nth(i)); await h.glide(ticks.nth(i)); await h.wait(700); }
          await h.wait(800);
          const cancel = box.locator('button', { hasText: /^Cancel$/ }).first();
          if(await cancel.count()) await h.click(cancel, h.page, { spot: false }); else await closeWindows(h);
        } },
      { id: 'open', seconds: 11, captions: [{ at: 0, text: 'Open Library Pack…: a preview first, always.' }],
        act: async (h) => { await h.click(h.page.locator('.rb-tab', { hasText: /^File$/ }), h.page, { spot: false }); const b = h.page.locator('#ribbon [data-tip-cmd="openLibraryPack"]:visible').first(); await h.spot(b); await h.glide(b); await h.wait(2000); } },
      { id: 'licence', seconds: 8, card: { kind: 'statement', lines: ['Every pack is CC BY 4.0:', 'share it, credit the author.'], bits: [] } },
    ],
    learned: ['A pack holds templates, recipes, functions', 'What they need comes along', 'Opening one shows a preview first'] },

  { id: 'D11', title: 'The community library', lessons: ['3.11'], zoom: ZOOM,
    hook: { lines: ['Someone already built it?', 'Take it.'], bits: ['📚', '🔍', '📈 Try', 'Preview'] },
    scenes: [
      { id: 'browse', seconds: 14, captions: [{ at: 0, text: 'File → Browse Library…: the community’s packs.' }],
        act: async (h) => { await h.click(h.page.locator('.rb-tab', { hasText: /^File$/ }), h.page, { spot: false }); const b = h.page.locator('#ribbon [data-tip-cmd="browseLibrary"]:visible').first(); await h.spot(b); await h.glide(b); await h.wait(2200); } },
      { id: 'how', seconds: 10, card: { kind: 'points', title: 'On fmide.pages.dev', lines: ['Search and filter every pack', 'Preview and add…: you choose what', '📈 Try in fmGraph before adding'] } },
      { id: 'try', seconds: 7, card: { kind: 'statement', lines: ['📈 Try in fmGraph:', 'move its sliders first.'], bits: ['📈'] } },
      { id: 'site', seconds: 9, card: { kind: 'statement', lines: ['Also on the web:', 'fmide.pages.dev/library'], bits: ['📦', '📦', '📦'] } },
      { id: 'safe', seconds: 7, card: { kind: 'points', title: 'Safe', lines: ['Every pack is checked before it’s listed', 'Nothing is ever sent from you'] } },
    ],
    learned: ['Browse Library lists every pack', 'Preview before anything is added', 'Try a board in fmGraph first'] },

  { id: 'D12', title: 'Share your pack with everyone', lessons: ['3.12'], zoom: ZOOM,
    hook: { lines: ['Built something useful?', 'Put it in the library.'], bits: ['GitHub', 'PASSED ✅', '📦'] },
    scenes: [
      { id: 'window', seconds: 15, captions: [{ at: 0, text: 'File → Share in the Community Library…' }],
        act: async (h) => { await h.command('shareLibraryPack'); await h.wait(3000); await closeWindows(h); } },
      { id: 'steps', seconds: 12, card: { kind: 'points', title: 'Four steps', lines: ['A free GitHub account', 'Upload the pack file', 'Create pull request', 'Wait for the check: PASSED ✅'] } },
      { id: 'live', seconds: 9, card: { kind: 'statement', lines: ['Accepted?', 'Live within the hour.'], bits: ['⏱'] } },
      { id: 'help', seconds: 4, card: { kind: 'statement', lines: ['Stuck?', 'Ask in a comment.'], bits: ['💬'] } },
      { id: 'terms', seconds: 9, card: { kind: 'points', title: 'Good to know', lines: ['Shared under CC BY 4.0', 'Use the same author name each time'] } },
    ],
    learned: ['Share starts from fmIDE', 'GitHub hosts the library', 'An automatic check comes first'] },
];

module.exports = { EPISODES };
