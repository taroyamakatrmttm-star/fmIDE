// Section A of the video course (tools/course.js): start here — the four apps, finding your
// way, documents, your settings, and the first model over time. From the manual's Part 1 and
// lessons 2.1–2.3 (docs/manual/), whose steps and numbers they follow.
//
// An episode: { id, title, lessons (the manual's lesson numbers), hook: { lines, bits? },
// start ('sample' | 'blank'), document? (the empty document opened first), setup?(h), scenes,
// learned (three or four lines for "You just saw") }. A scene: { id, seconds, on? (the page:
// 'fmIDE', or a window a scene before opened, 'excel' / 'graph'), captions: [{ at, text }],
// captionAt?, act(h, say) } — or { id, seconds, card } for a card in the middle. The helpers
// h are tools/record-course.js's.
'use strict';

const EPISODES = [
  { id: 'A01', title: 'Four apps, one model', lessons: ['1.1', '1.2'], start: 'sample',
    hook: { lines: ['Build it.', 'Export it.', 'Play with it.', 'Share it.'], bits: ['fmIDE', 'Excel', 'fmGraph', 'fmShowcase', '×', '+', '=E7-E8'] },
    setup: async (h) => { await h.fm(() => { fm.showcaseChooseForMe(); }); },
    scenes: [
      { id: 'build', seconds: 8, captions: [{ at: 0, text: 'fmIDE: your model, drawn as boxes and arrows.' }],
        act: async (h) => {
          await h.click(h.page.locator('#welcomeCard .welcome-sample'));
          await h.spot(await h.node('Unit Price'));
          await h.glide(await h.node('Unit Price'));
          await h.glide(await h.node('Revenue'));
          await h.spot(await h.node('Revenue'));
        } },
      { id: 'apps', seconds: 5, captions: [{ at: 0, text: 'File tab, App group: every app, one click away.' }],
        act: async (h) => {
          await h.click(h.page.locator('.rb-tab', { hasText: /^File$/ }), h.page, { spot: false });
          await h.spot(h.page.locator('#ribbon [data-tip-cmd="makeShowcaseViewer"]:visible').first());
          await h.wait(1500);
        } },
      { id: 'to-excel', seconds: 4, captions: [{ at: 0, text: 'One click: the model is in ExcelExporter.' }],
        act: async (h) => { await h.openWindow('openExcelExporter', 'excel'); } },
      { id: 'excel', on: 'excel', seconds: 7, captions: [{ at: 0, text: 'ExcelExporter writes real formulas.' }],
        act: async (h) => {
          const x = h.pages.excel;
          await x.locator('#afterLoad').waitFor();
          await h.wait(900, x);
          await h.spot(x.locator('#btnGenerate'), x);
          await h.glide(x.locator('#btnGenerate'), x);
          await h.wait(1200, x);
          // ← Back to fmIDE closes this window: pressed without waiting on it afterwards.
          const back = x.locator('#btnBackToFmide');
          await h.glide(back, x);
          await h.spot(back, x);
          await h.wait(300, x);
          await back.click();
        } },
      { id: 'to-graph', seconds: 4, captions: [{ at: 0, text: 'One click: the model is in fmGraph.' }],
        act: async (h) => { await h.openWindow('openFmGraph', 'graph'); } },
      { id: 'graph', on: 'graph', seconds: 9, captionAt: 'top', captions: [{ at: 0, text: 'fmGraph: sliders move every bar they reach.' }],
        act: async (h) => {
          const g = h.pages.graph;
          await g.waitForFunction(() => window.fmGraph && fmGraph.boards().length > 0);
          await g.evaluate(() => { fmGraph.setSliderLook('all', 'folded'); fmGraph.board().items.forEach(w => fmGraph.setWide(w.id, true)); });
          await h.wait(500, g);
          const s = await g.evaluate(() => { const x = fmGraph.board().sliders[0]; return { id: x.id, min: x.min, max: x.max, base: x.base == null ? (x.min + x.max) / 2 : x.base }; });
          await require('../film.js').dragSlider(g, g.locator('.slider-widget[data-id="' + s.id + '"]'), s, s.max, h.P);
          await h.wait(800, g);
        } },
      { id: 'share', seconds: 4, card: { kind: 'statement', lines: ['And fmShowcase', 'shares it, read-only.'], bits: [] } },
      { id: 'anywhere', seconds: 6, card: { kind: 'points', title: 'Runs anywhere', lines: ['One HTML file, straight from disk', 'Or fmide.pages.dev, or installed', 'Offline. Nothing uploaded.'] } },
    ],
    learned: ['fmIDE builds the model', 'ExcelExporter writes the workbook', 'fmGraph shows what moves it', 'Every app opens with one click'] },

  { id: 'A02', title: 'Never hunt for a command', lessons: ['1.3'], start: 'sample',
    hook: { lines: ['Every command.', 'One ribbon.', 'Zero hunting.'], bits: ['Home', 'Insert', 'Model', 'Alt', 'H', 'F1'] },
    scenes: [
      { id: 'welcome', seconds: 6, captions: [{ at: 0, text: 'First visit? A card offers a tour or a blank start.' }],
        act: async (h) => {
          await h.glide(h.page.locator('#welcomeCard .welcome-tour'));
          await h.wait(1200);
          await h.click(h.page.locator('#welcomeCard .welcome-sample'));
        } },
      { id: 'tabs', seconds: 10, captions: [{ at: 0, text: 'Seven tabs hold every command.' }],
        act: async (h) => {
          for(const t of ['Insert', 'Arrange', 'Model', 'View', 'Home']){
            await h.click(h.page.locator('.rb-tab', { hasText: new RegExp('^' + t + '$') }), h.page, { spot: false });
            await h.wait(650);
          }
        } },
      { id: 'tips', seconds: 9, captions: [{ at: 0, text: 'Pause on a button: its name, keys and what it does.' }],
        act: async (h) => {
          const b = h.page.locator('#ribbon [data-tip-cmd="addRect"]:visible').first();
          await h.glide(b);
          await h.wait(2600);
          await h.glide(h.page.locator('#ribbon [data-tip-cmd="addPeriodShift"]:visible').first());
          await h.wait(2600);
        } },
      { id: 'learn', seconds: 9, captions: [{ at: 0, text: 'F1 on a tip opens its Help topic.' }],
        act: async (h) => {
          await h.glide(h.page.locator('#ribbon [data-tip-cmd="addOperator"]:visible').first());
          await h.wait(1500);
          await h.keys('F1');
          await h.wait(2500);
          await h.click(h.page.locator('#helpPanel .help-close:visible, #helpPanel button[aria-label*="Close" i]').first(), h.page, { spot: false });
        } },
      { id: 'qat', seconds: 6, captions: [{ at: 0, text: 'Quick Access: Undo, Redo, Evaluate, Search.' }],
        act: async (h) => { await h.spot(h.page.locator('.rb-qat')); await h.glide(h.page.locator('.rb-qat')); await h.wait(1800); } },
      { id: 'keytips', seconds: 9, captions: [{ at: 0, text: 'Tap Alt: a letter on every tab and button.' }],
        act: async (h) => {
          await h.page.mouse.move(500, 420, { steps: 8 });
          await h.keys('Alt');
          await h.wait(1600);
          await h.keys('H');
          await h.wait(2200);
          await h.keys('Escape');
          await h.keys('Escape');
        } },
    ],
    learned: ['Seven tabs, every command', 'Tips name the keys; F1 explains', 'Quick Access stays in reach', 'Alt shows a KeyTip on everything'] },

  { id: 'A03', title: 'Ctrl+K finds anything', lessons: ['1.3'], start: 'blank',
    hook: { lines: ['Don’t remember where it is?', 'Just type.'], bits: ['Ctrl', 'K', 'peri', 'ope', 'tem'] },
    scenes: [
      { id: 'open', seconds: 11, captions: [{ at: 0, text: 'Ctrl+K opens the Command Launcher.' }, { at: 3, text: 'Type part of a name: commands, Help, tutorials.' }],
        act: async (h) => {
          await h.keys('ControlOrMeta+K');
          await h.wait(500);
          await h.type('peri');
          await h.wait(3500);
        } },
      { id: 'run', seconds: 10, captions: [{ at: 0, text: 'Enter runs it. Here: Add Period Shift.' }],
        act: async (h) => {
          await h.page.keyboard.press('ControlOrMeta+A');
          await h.type('add period shift');
          await h.wait(1200);
          await h.keys('Enter');
          await h.wait(1500);
        } },
      { id: 'topics', seconds: 8, captions: [{ at: 0, text: 'Help topics too: Enter opens one beside you.' }],
        act: async (h) => {
          await h.keys('ControlOrMeta+K');
          await h.type('zoom');
          await h.wait(2500);
          await h.keys('Escape');
        } },
      { id: 'tutorial', seconds: 7, captions: [{ at: 0, text: 'And every tutorial, by name.' }],
        act: async (h) => {
          await h.keys('ControlOrMeta+K');
          await h.type('tutorial');
          await h.wait(2500);
          await h.keys('Escape');
        } },
      { id: 'again', seconds: 11, captions: [{ at: 0, text: 'Any command, any time: no mouse needed.' }],
        act: async (h) => {
          await h.keys('ControlOrMeta+K');
          await h.type('evaluate');
          await h.wait(1500);
          await h.keys('Escape');
          await h.wait(800);
        } },
    ],
    learned: ['Ctrl+K (⌘K on a Mac) opens the launcher', 'Part of a name is enough', 'Commands, Help topics and tutorials', 'Enter runs it, Esc closes it'] },

  { id: 'A04', title: 'Help that stays beside you', lessons: ['1.3'], start: 'blank',
    hook: { lines: ['Stuck?', 'Help opens beside your work,', 'not on top of it.'], bits: ['F1', '?', '⤢', '📖'] },
    scenes: [
      { id: 'open', seconds: 9, captions: [{ at: 0, text: 'F1 opens Help beside the canvas.' }],
        act: async (h) => {
          await h.keys('F1');
          await h.wait(800);
          await h.click(h.page.locator('#helpPanel .help-search'));
          await h.type('period');
          await h.wait(1800);
        } },
      { id: 'topic', seconds: 9, captions: [{ at: 0, text: 'A command in a topic is a button that runs it.' }],
        act: async (h) => {
          await h.click(h.page.locator('#helpPanel .help-topic-link:visible', { hasText: 'Periods and the timeline' }).first());
          await h.wait(1500);
          await h.click(h.page.locator('#helpPanel .help-expand'));
          await h.wait(1600);
          await h.click(h.page.locator('#helpPanel .help-expand'));
        } },
      { id: 'tutorials', seconds: 9, captions: [{ at: 0, text: 'Tutorials and What’s new sit at the top.' }],
        act: async (h) => {
          await h.click(h.page.locator('#helpPanel .help-back:visible').first());
          const box = h.page.locator('#helpPanel .help-search');
          await box.fill('');
          await box.dispatchEvent('input');
          await h.wait(600);
          const tut = h.page.locator('#helpPanel .help-tutorial:visible').first();
          await h.glide(tut);
          await h.spot(tut);
          await h.wait(1500);
          const news = h.page.locator('#helpPanel .help-news-all:visible').first();
          await h.glide(news);
          await h.spot(news);
          await h.wait(1500);
        } },
      { id: 'manual', seconds: 5, captions: [{ at: 0, text: '📖 The whole manual, one click away (online).' }],
        act: async (h) => { const m = h.page.locator('#helpPanel .help-manual:visible').first(); await h.glide(m); await h.spot(m); await h.wait(1800); } },
      { id: 'window', seconds: 9, captions: [{ at: 0, text: 'Every window has a ? for its own topic.' }],
        act: async (h) => {
          await h.command('managePeriods');
          const q = h.dialog().locator('.window-help');
          await h.click(q);
          await h.wait(2200);
          await h.click(h.dialog().locator('button', { hasText: /^Done$/ }), h.page, { spot: false });
        } },
      { id: 'tour', seconds: 9, captions: [{ at: 0, text: 'A tutorial points at each step as you go.' }],
        act: async (h) => {
          // Help open at its first page (the ? left it on a topic).
          const panel = h.page.locator('#helpPanel');
          if(!await panel.isVisible()) await h.keys('F1');
          const back = panel.locator('.help-back:visible');
          if(await back.count()) await h.click(back.first(), h.page, { spot: false });
          await h.click(h.page.locator('#helpPanel .help-tutorial[data-tutorial="first-model"] .help-tutorial-start'));
          await h.wait(1200);
          await h.click(h.page.locator('#tutorialCard .tutorial-next'));
          await h.wait(2500);
        } },
    ],
    learned: ['F1 opens Help beside the canvas', 'Search any topic; commands are buttons', 'Seven tutorials, step by step', 'What’s new lists every update'] },

  { id: 'A05', title: 'Save it. Open it. Never lose it.', lessons: ['1.4'], start: 'blank',
    hook: { lines: ['Crashed browser?', 'Your work is still there.'], bits: ['.fmide', 'Ctrl+S', '•', 'Open Recent'] },
    scenes: [
      { id: 'change', seconds: 8, captions: [{ at: 0, text: 'Change anything: the document has work to save.' }],
        act: async (h) => {
          await h.addRect(['Price', '10', '$/t']);
          await h.wait(800);
        } },
      { id: 'save', seconds: 7, captions: [{ at: 0, text: 'Ctrl+S saves it as one .fmide file.' }],
        act: async (h) => {
          const [dl] = await Promise.all([h.page.waitForEvent('download').catch(() => null), h.keys('ControlOrMeta+S')]);
          if(dl) await dl.path();
          await h.wait(1200);
        } },
      { id: 'new', seconds: 6, captions: [{ at: 0, text: 'File → New: a clean, untitled document.' }],
        act: async (h) => {
          await h.command('newDocument');
          const ok = h.page.locator('.modal-box button.danger');
          if(await ok.count()) await h.click(ok.first());
          await h.wait(1500);
        } },
      { id: 'recent', seconds: 12, captions: [{ at: 0, text: 'File → Open Recent: your last ten documents.' }, { at: 5, text: 'Pick one: your model is back.' }],
        act: async (h) => {
          await h.command('openRecent');
          await h.wait(2500);
          const item = h.dialog().locator('button, li, div[role=button], .recent-item').filter({ hasText: 'My model' }).first();
          if(await item.count()) await h.click(item); else await h.keys('Escape');
          await h.wait(1500);
        } },
      { id: 'autosave', seconds: 5, card: { kind: 'points', title: 'Autosave', lines: ['Kept in the browser every few seconds', 'Back after a crash, ready to save', 'A safety net: still save your files'] } },
      { id: 'files', seconds: 5, card: { kind: 'points', title: 'Other files', lines: ['System: the model, for every app', 'Module: one canvas', 'Workspace: with templates and macros'] } },
      { id: 'safe', seconds: 4, card: { kind: 'statement', lines: ['A file from anyone is safe:', 'shown as text, never run.'], bits: [] } },
    ],
    learned: ['A document is one .fmide file', 'Ctrl+S saves; • means unsaved', 'Open Recent: the last ten', 'Autosave brings work back after a crash'] },

  { id: 'A06', title: 'Make it yours', lessons: ['1.5'], start: 'blank',
    hook: { lines: ['Your keys.', 'Your ribbon.', 'On every computer.'], bits: ['Alt+R', '⌘', 'Ctrl+F1', 'Preferences'] },
    scenes: [
      { id: 'shortcuts', seconds: 16, captions: [{ at: 0, text: 'View → Keyboard Shortcuts: any keys for any command.' }],
        act: async (h) => {
          await h.command('openShortcuts');
          const box = h.dialog();
          await box.waitFor();
          const row = box.locator('tr, .shortcut-row, li').filter({ hasText: /^\s*Add Rectangle/ }).first();
          await row.scrollIntoViewIfNeeded();
          await h.click(row.locator('button', { hasText: /^Change$/ }));
          await h.keys('Alt+R');
          await h.wait(1500);
          await h.click(box.locator('button', { hasText: /^Close$/ }).last());
        } },
      { id: 'try', seconds: 9, captions: [{ at: 0, text: 'Now Alt+R adds a rectangle.' }],
        act: async (h) => {
          await h.keys('Alt+R');
          await h.wait(500);
          await h.type('Mine');
          await h.page.keyboard.press('Enter');
          await h.wait(1200);
        } },
      { id: 'customize', seconds: 9, captions: [{ at: 0, text: 'Customize Ribbon: your tabs, groups, buttons.' }],
        act: async (h) => {
          await h.command('customizeRibbon');
          await h.dialog().waitFor();
          await h.wait(2500);
          await h.click(h.dialog().locator('button', { hasText: /^Done$/ }).last());
        } },
      { id: 'fold', seconds: 8, captions: [{ at: 0, text: 'Or fold it away for room (Ctrl+F1).' }],
        act: async (h) => {
          await h.command('toggleRibbon');
          await h.wait(2000);
          await h.click(h.page.locator('.rb-tab', { hasText: /^View$/ }), h.page, { spot: false });
          await h.command('toggleRibbon');
          await h.wait(1200);
        } },
      { id: 'carry', seconds: 5, card: { kind: 'points', title: 'Take them with you', lines: ['File → Export Preferences…', 'Import them on another computer', 'Your models are never touched'] } },
    ],
    learned: ['Set any keys for any command', 'Customize or fold the ribbon', 'One Preferences file carries it all'] },

  { id: 'A07', title: 'Your first model', lessons: ['2.1'], start: 'blank',
    hook: { lines: ['Revenue = Price × Quantity.', 'Drawn, not typed.'], bits: ['=B3*B4', 'Price', 'Quantity', '×', '$/t', 't'] },
    scenes: [
      { id: 'price', seconds: 9, captions: [{ at: 0, text: 'A rectangle: name, value, unit. Shift+Enter between.' }],
        act: async (h) => { await h.addRect(['Price', '10', '$/t']); await h.place('Price', 80, 40); } },
      { id: 'more', seconds: 12, captions: [{ at: 0, text: 'Quantity, then Revenue: no value, it is worked out.' }],
        act: async (h) => {
          await h.addRect(['Quantity', '5', 't']); await h.place('Quantity', 80, 200);
          await h.addRect(['Revenue']); await h.place('Revenue', 560, 120);
        } },
      { id: 'op', seconds: 6, captions: [{ at: 0, text: 'An operator combines them: ×.' }],
        act: async (h) => { await h.addOperator('×'); await h.place({ op: '×' }, 360, 135); await h.wait(400); } },
      { id: 'arrows', seconds: 9, captions: [{ at: 0, text: 'Arrows show where each number comes from.' }],
        act: async (h) => {
          await h.arrow('Price', { op: '×' });
          await h.arrow('Quantity', { op: '×' });
          await h.arrow({ op: '×' }, 'Revenue');
        } },
      { id: 'evaluate', seconds: 7, captions: [{ at: 0, text: 'Evaluate (F9): Revenue = 50, in $.' }],
        act: async (h) => { await h.page.keyboard.press('Escape'); await h.keys('F9'); await h.spot(await h.node('Revenue')); await h.wait(1500); } },
      { id: 'units', seconds: 5, card: { kind: 'statement', lines: ['$/t × t = $', 'Units, worked out for you.'], bits: [] } },
    ],
    learned: ['Rectangles hold numbers and units', 'Operators combine them', 'Arrows say where numbers come from', 'F9 works it out, units too'] },

  { id: 'A08', title: 'Inputs, calculations and changes', lessons: ['2.1'], start: 'blank',
    document: { name: 'First model.fmide', periods: ['Period 1'], canvas: 'Canvas 1',
      nodes: [
        { id: 'p', type: 'value', x: 80, y: 40, text: 'Price\n10\n$/t' },
        { id: 'q', type: 'value', x: 80, y: 200, text: 'Quantity\n5\nt' },
        { id: 'm', type: 'operator', x: 360, y: 135, text: '×' },
        { id: 'r', type: 'value', x: 560, y: 120, text: 'Revenue' },
      ],
      edges: [{ id: 'e1', from: 'p', to: 'm' }, { id: 'e2', from: 'q', to: 'm' }, { id: 'e3', from: 'm', to: 'r' }] },
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Change one number.', 'Everything follows.'], bits: ['10 → 12', '50 → 60', 'Ctrl+Z', 'F9'] },
    scenes: [
      { id: 'kinds', seconds: 9, captions: [{ at: 0, text: 'No arrow in: an input. Arrow in: a calculation.' }],
        act: async (h) => { await h.spot(await h.node('Price')); await h.wait(1600); await h.spot(await h.node('Revenue')); await h.wait(1600); } },
      { id: 'edit', seconds: 12, captions: [{ at: 0, text: 'Double-click to edit: Price 12, then F9.' }],
        act: async (h) => {
          const p = await h.node('Price');
          await h.glide(p);
          await p.dblclick();
          await h.page.locator('#canvas textarea').waitFor();
          await h.page.keyboard.press('ControlOrMeta+A');
          await h.type('Price');
          await h.keys('Shift+Enter');
          await h.type('12');
          await h.keys('Shift+Enter');
          await h.type('$/t');
          await h.page.keyboard.press('Enter');
          await h.keys('F9');
          await h.spot(await h.node('Revenue'));
          await h.wait(1200);
        } },
      { id: 'undo', seconds: 9, captions: [{ at: 0, text: 'Delete removes. Ctrl+Z brings it back.' }],
        act: async (h) => {
          await h.click(await h.node('Quantity'), h.page, { spot: false });
          await h.keys('Delete');
          await h.wait(900);
          await h.keys('ControlOrMeta+Z');
          await h.wait(1200);
        } },
      { id: 'buttons', seconds: 12, captions: [{ at: 0, text: 'Selected: 🔌 ⇄ 🎨 🕒 📈, each in its episode.' }],
        act: async (h) => {
          const p = await h.node('Price');
          await h.click(p, h.page, { spot: false });
          for(const b of ['.plug-btn', '.io-btn', '.props-btn', '.period-btn', '.curve-btn']){ await h.spot(p.locator(b)); await h.glide(p.locator(b)); await h.wait(700); }
        } },
      { id: 'rule', seconds: 5, card: { kind: 'statement', lines: ['Inputs: typed.', 'Everything else: worked out.'], bits: [] } },
    ],
    learned: ['Inputs: no arrow in', 'Calculations: fed by an arrow', 'Double-click to edit, F9 to work out', 'Delete and Ctrl+Z'] },

  { id: 'A09', title: 'Time, built in', lessons: ['2.2'], start: 'blank',
    document: { name: 'Over time.fmide', periods: ['Period 1'], canvas: 'Canvas 1',
      nodes: [
        { id: 'p', type: 'value', x: 80, y: 40, text: 'Price\n10\n$/t' },
        { id: 'q', type: 'value', x: 80, y: 200, text: 'Quantity\n5\nt' },
        { id: 'm', type: 'operator', x: 360, y: 135, text: '×' },
        { id: 'r', type: 'value', x: 560, y: 120, text: 'Revenue' },
      ],
      edges: [{ id: 'e1', from: 'p', to: 'm' }, { id: 'e2', from: 'q', to: 'm' }, { id: 'e3', from: 'm', to: 'r' }] },
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['One model.', 'Every year.', 'No copying across.'], bits: ['2027', '2028', '2029', '→', '📈'] },
    scenes: [
      { id: 'periods', seconds: 11, captions: [{ at: 0, text: 'Manage Periods: five periods, one timeline.' }],
        act: async (h) => {
          await h.command('managePeriods');
          const box = h.dialog();
          await h.P.fill(h.page, box.locator('input[type=number]'), '5');
          await h.click(box.locator('button', { hasText: /^Set$/ }));
          await h.wait(500);
          await h.click(box.locator('button', { hasText: /^Done$/ }));
        } },
      { id: 'names', seconds: 11, captions: [{ at: 0, text: 'Name them as you like: 2027 to 2031.' }],
        act: async (h) => {
          await h.command('managePeriods');
          const box = h.dialog();
          const names = box.locator('input[type=text]');
          for(let i = 0; i < 5; i++) await h.P.fill(h.page, names.nth(i), String(2027 + i));
          await h.click(box.locator('button', { hasText: /^Done$/ }));
        } },
      { id: 'values', seconds: 16, captionAt: 'top', captions: [{ at: 0, text: '📈 gives an input a value in every period.' }],
        act: async (h) => {
          const p = await h.node('Price');
          await h.click(p, h.page, { spot: false });
          await h.click(p.locator('.curve-btn'));
          const box = h.dialog();
          await box.waitFor();
          await h.P.fill(h.page, box.locator('input').nth(1), '15');
          // The boxes: Min, Max, then one per period.
          const values = ['10', '11', '12', '12', '12'];
          for(let i = 1; i < values.length; i++) await h.P.fill(h.page, box.locator('input').nth(2 + i), values[i]);
          await h.wait(800);
          await h.click(box.locator('button', { hasText: /^Save$/ }));
          await h.keys('F9');
        } },
      { id: 'step', seconds: 12, captions: [{ at: 0, text: 'Step through: Revenue 50, 55, 60, 60, 60.' }],
        act: async (h) => {
          for(let i = 0; i < 4; i++){ await h.command('nextPeriod'); await h.wait(900); }
        } },
    ],
    learned: ['One timeline for every canvas, named your way', 'Next and Previous Period step through it', '📈: a value in every period', 'Fewer values are held flat'] },

  { id: 'A10', title: 'Carry it forward', lessons: ['2.3'], start: 'blank',
    document: { name: 'Corkscrew.fmide', periods: ['Period 1', 'Period 2', 'Period 3', 'Period 4', 'Period 5'], canvas: 'Balance' },
    hook: { lines: ['Opening + additions = closing.', 'Next year starts', 'where this one ends.'], bits: ['−1', '100', '120', '140', '160'] },
    scenes: [
      { id: 'build', seconds: 20, captions: [{ at: 0, text: 'Opening 100, Additions 20, and Closing.' }],
        act: async (h) => {
          await h.addRect(['Opening', '100']); await h.place('Opening', 60, 20);
          await h.addRect(['Additions', '20']); await h.place('Additions', 60, 160);
          await h.addRect(['Closing']); await h.place('Closing', 520, 90);
          await h.addOperator('+'); await h.place({ op: '+' }, 340, 100);
        } },
      { id: 'wire', seconds: 10, captions: [{ at: 0, text: 'Wire them: Closing is 120.' }],
        act: async (h) => {
          await h.arrow('Opening', { op: '+' });
          await h.arrow('Additions', { op: '+' });
          await h.arrow({ op: '+' }, 'Closing');
          await h.keys('F9');
        } },
      { id: 'shift', seconds: 12, captions: [{ at: 0, text: 'A period shift passes last period’s Closing back.' }],
        act: async (h) => {
          await h.command('addPeriodShift');
          await h.place({ shift: true }, 340, 250);
          await h.arrow('Closing', { shift: true });
          await h.arrow({ shift: true }, 'Opening');
          await h.keys('F9');
        } },
      { id: 'step', seconds: 10, captions: [{ at: 0, text: 'Closing: 120, 140, 160, 180, 200.' }],
        act: async (h) => { for(let i = 0; i < 4; i++){ await h.command('nextPeriod'); await h.wait(900); } } },
    ],
    learned: ['A period shift reads another period', '−1: the period before', 'A corkscrew in four boxes', 'Period 1 uses its own number'] },

  { id: 'A11', title: 'Own numbers, any distance', lessons: ['2.3'], start: 'blank',
    document: { name: 'Corkscrew.fmide', periods: ['Period 1', 'Period 2', 'Period 3', 'Period 4', 'Period 5'], canvas: 'Balance',
      nodes: [
        { id: 'o', type: 'value', x: 60, y: 20, text: 'Opening\n100' },
        { id: 'a', type: 'value', x: 60, y: 160, text: 'Additions\n20' },
        { id: 'p', type: 'operator', x: 340, y: 100, text: '+' },
        { id: 'c', type: 'value', x: 520, y: 90, text: 'Closing' },
        { id: 's', type: 'periodShift', x: 340, y: 250, shift: -1 },
      ],
      edges: [{ id: 'e1', from: 'o', to: 'p' }, { id: 'e2', from: 'a', to: 'p' }, { id: 'e3', from: 'p', to: 'c' }, { id: 'e4', from: 'c', to: 's' }, { id: 'e5', from: 's', to: 'o' }] },
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    hook: { lines: ['Actuals typed in.', 'Forecast worked out.', 'Same box.'], bits: ['🕒', '−12', '+1', 'First period only'] },
    scenes: [
      { id: 'own', seconds: 15, captions: [{ at: 0, text: '🕒 picks the periods that use its own number.' }],
        act: async (h) => {
          const o = await h.node('Opening');
          await h.click(o, h.page, { spot: false });
          await h.click(o.locator('.period-btn'));
          const box = h.dialog();
          await h.click(box.locator('button', { hasText: /First period only/ }));
          await h.click(box.locator('button', { hasText: /^Save$/ }));
          await h.keys('F9');
          await h.wait(800);
        } },
      { id: 'ticks', seconds: 11, captions: [{ at: 0, text: 'Tick any periods: typed actuals, then a forecast.' }],
        act: async (h) => {
          const o = await h.node('Opening');
          await h.click(o, h.page, { spot: false });
          await h.click(o.locator('.period-btn'));
          const box = h.dialog();
          await h.click(box.locator('input[type=checkbox]').nth(1));
          await h.wait(1200);
          await h.click(box.locator('input[type=checkbox]').nth(1));
          await h.click(box.locator('button', { hasText: /^Save$/ }));
        } },
      { id: 'distance', seconds: 16, captions: [{ at: 0, text: 'Double-click a shift: −12 last year, +1 next period.' }],
        act: async (h) => {
          const s = await h.node({ shift: true });
          await h.glide(s);
          await h.spot(s);
          await h.wait(1500);
          await h.fm(() => { const id = fm.nodes().find(n => n.type === 'periodShift').id; fm.setShift('#' + id, -2); fm.evaluate(); });
          await h.wait(1800);
          await h.fm(() => { const id = fm.nodes().find(n => n.type === 'periodShift').id; fm.setShift('#' + id, -1); fm.evaluate(); });
          await h.wait(1200);
        } },
      { id: 'fast', seconds: 5, card: { kind: 'statement', lines: ['60 periods?', 'Under a second.'], bits: ['P1', 'P12', 'P24', 'P60'] } },
    ],
    learned: ['🕒: typed numbers in chosen periods', 'Shifts read any distance away', 'Each period worked out once'] },
];

module.exports = { EPISODES };
