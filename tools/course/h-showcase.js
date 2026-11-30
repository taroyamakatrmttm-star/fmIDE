// Section H of the video course (tools/course.js): fmShowcase, the showcase viewer — making one,
// putting Excel in it, making many at once, the gallery, and simplifying a model for a lesson.
// From the manual's Part 8, with its sample files (tests/fixtures/viewer/, tests/fixtures/simplify/).
// The viewers a scene makes are opened in a page of their own (the "viewer" page), as a visitor
// would open the file.
'use strict';

const dialog = (h) => h.page.locator('.modal-box').last();
const V = (h) => h.pages.viewer;
const spotV = async (h, sel, ms = 900) => { const l = V(h).locator(sel).filter({ visible: true }).first(); if(await l.count()){ await h.spot(l, V(h)); await h.glide(l, V(h)); } await h.wait(ms, V(h)); };

// Makes the viewer through window.fm (as Make viewer does) and opens it in a page of its own.
async function makeAndOpen(h, opts){
  const text = await h.fm(async (o) => (await fm.makeShowcaseViewer(Object.assign({ download: false }, o))).text, opts || {});
  const p = await h.page.context().newPage();
  await p.setContent(text, { waitUntil: 'load' });
  await p.waitForFunction(() => window.fmViewer && fmViewer.board && fmViewer.board());
  h.pages.viewer = p;
  return p;
}

const EPISODES = [
  { id: 'H01', title: 'Make a showcase viewer', lessons: ['8.1'], zoom: 1, documentFile: 'tests/fixtures/viewer/every-widget.fmide',
    hook: { lines: ['Show your model.', 'Don’t send your model.'], bits: ['🖼', '.html', 'read-only'] },
    scenes: [
      { id: 'window', seconds: 13, captions: [{ at: 0, text: 'File → Make Showcase Viewer…: a title, the canvases.' }],
        act: async (h) => {
          await h.command('makeShowcaseViewer');
          const box = dialog(h);
          await box.waitFor();
          const title = box.locator('input[type=text]').first();
          if(await title.count()) await h.P.fill(h.page, title, 'Prices and cash');
          await h.wait(2000);
        } },
      { id: 'choose', seconds: 10, captions: [{ at: 0, text: 'Which canvases, which years, which boards.' }],
        act: async (h) => { const box = dialog(h); await h.spot(box.locator('input[type=checkbox]').first()); await h.wait(1500); const b = box.locator('select').first(); if(await b.count()) await h.spot(b); await h.wait(1500); } },
      { id: 'make', seconds: 6, captions: [{ at: 0, text: 'Make viewer: one HTML file.' }],
        act: async (h) => { await h.spot(dialog(h).locator('button.primary').last()); await h.wait(800); await h.page.keyboard.press('Escape'); await makeAndOpen(h, { title: 'Prices and cash' }); } },
      { id: 'board', on: 'viewer', seconds: 12, captions: [{ at: 0, text: 'The visitor’s Board: sliders, charts, Play.' }],
        act: async (h) => { await h.wait(800, V(h)); const s = await V(h).evaluate(() => { const x = fmViewer.board().sliders[0]; return x ? { id: x.id, min: x.min, max: x.max, name: x.name } : null; }); if(s){ await require('../film.js').dragSlider(V(h), V(h).locator('.slider-widget', { hasText: s.name }).first(), s, s.min + (s.max - s.min) * 0.8, h.P); } await h.wait(1500, V(h)); } },
      { id: 'logic', on: 'viewer', seconds: 10, captions: [{ at: 0, text: 'The Logic: the canvases, read-only.' }],
        act: async (h) => { const b = V(h).locator('button', { hasText: /^Logic$/ }).first(); if(await b.count()) await h.click(b, V(h)); await h.wait(2500, V(h)); } },
      { id: 'never', seconds: 5, card: { kind: 'points', title: 'The viewer', lines: ['Opens in any browser, offline', 'Nothing to edit, nothing sent'] } },
    ],
    learned: ['Make Showcase Viewer…: one file', 'Visitors move sliders, never the model', 'Board and Logic views'] },

  { id: 'H02', title: 'Excel inside the viewer', lessons: ['8.2'], zoom: 1, documentFile: 'tests/fixtures/viewer/every-widget.fmide',
    hook: { lines: ['Their sliders,', 'in a real workbook.'], bits: ['⬇ Excel', '.xlsx', 'scenario'] },
    scenes: [
      { id: 'tick', seconds: 11, captions: [{ at: 0, text: 'Tick Include an Excel workbook.' }],
        act: async (h) => {
          await h.command('makeShowcaseViewer');
          const box = dialog(h); await box.waitFor();
          const t = box.locator('label', { hasText: /Excel workbook/ }).first();
          if(await t.count()) await h.spot(t);
          await h.wait(2500);
          await h.page.keyboard.press('Escape');
        } },
      { id: 'made', seconds: 10, captions: [{ at: 0, text: 'ExcelExporter makes it, and it’s carried inside.' }],
        act: async (h) => { await makeAndOpen(h, { title: 'Prices and cash', excel: true }); await h.wait(1000); } },
      { id: 'scenario', on: 'viewer', seconds: 13, captions: [{ at: 0, text: 'A scenario or my sliders: ⬇ Excel writes them in.' }],
        act: async (h) => { await spotV(h, 'button:has-text("High price")', 1000); await V(h).locator('button', { hasText: 'High price' }).first().click().catch(() => {}); await h.wait(1000, V(h)); await spotV(h, 'button:has-text("Excel")', 2000); } },
      { id: 'patch', seconds: 7, card: { kind: 'statement', lines: ['The author’s workbook,', 'the visitor’s numbers.'], bits: ['📊'] } },
      { id: 'formulas', seconds: 6, card: { kind: 'statement', lines: ['Real formulas,', 'still live.'], bits: ['fx'] } },
    ],
    learned: ['Tick Include an Excel workbook', '⬇ Excel writes the visitor’s case', 'A workbook that still calculates'] },

  { id: 'H03', title: 'Many viewers at once', lessons: ['8.3'], zoom: 1, documentFile: 'tests/fixtures/viewer/batch/shop-b.fmide',
    hook: { lines: ['Thirty models?', 'Thirty viewers.', 'One command.'], bits: ['⚙', '×30', 'recipe'] },
    scenes: [
      { id: 'choose', seconds: 14, captions: [{ at: 0, text: 'No board yet? Choose for me picks sliders and bars.' }],
        act: async (h) => { await h.command('makeShowcaseViewer'); const box = dialog(h); await box.waitFor(); const b = box.locator('button', { hasText: /Choose for me/ }).first(); if(await b.count()){ await h.click(b); } await h.wait(2500); await h.page.keyboard.press('Escape'); await makeAndOpen(h, { title: 'shop-b: the shop' }); } },
      { id: 'command', seconds: 13, card: { kind: 'code', title: 'Terminal', lines: [
        'npm run make-viewers -- --recipe shops.recipe.json \\',
        '    --out out/shops shop-a.fmide shop-b.fmide shop-c.fmide',
        '',
        '3 viewers made in 6.2 s (3 with notes: see report.txt)'] } },
      { id: 'recipe', seconds: 8, card: { kind: 'points', title: 'The recipe', lines: ['Boards by rectangle name', '“auto” chooses for each model', 'A report says what was left out'] } },
      { id: 'open', on: 'viewer', seconds: 12, captions: [{ at: 0, text: 'Each a viewer of its own, with its workbook.' }],
        act: async (h) => { await h.wait(1000, V(h)); await spotV(h, '.slider-widget', 2500); } },
    ],
    learned: ['Choose for me picks a board', 'make-viewers: many at once', 'A report for every model'] },

  { id: 'H04', title: 'The showcase gallery', lessons: ['8.4'], zoom: 1, documentFile: 'tests/fixtures/viewer/batch/shop-b.fmide',
    setup: async (h) => { await makeAndOpen(h, { title: 'shop-b: the shop' }); },
    hook: { lines: ['Every viewer,', 'one gallery page.'], bits: ['▦', '🔍', 'List'] },
    scenes: [
      { id: 'make', seconds: 12, card: { kind: 'code', title: 'Terminal', lines: [
        'npm run make-viewers -- --pictures --out gallery …',
        'npm run build',
        'npm run serve        # http://localhost:8080/gallery/',
        'npm run deploy       # fmide.pages.dev/gallery'] } },
      { id: 'page', seconds: 8, card: { kind: 'points', title: 'The gallery', lines: ['A card per viewer, with its picture', 'Search, and Grid or List', 'Sections from gallery.json'] } },
      { id: 'open', on: 'viewer', seconds: 11, captions: [{ at: 0, text: 'Open one: the viewer, full screen.' }],
        act: async (h) => { await h.wait(1500, V(h)); await spotV(h, '.slider-widget', 2500); } },
      { id: 'share', on: 'viewer', seconds: 10, captions: [{ at: 0, text: '⇪ Share link: send the address.' }],
        act: async (h) => { await spotV(h, 'button:has-text("Share")', 2500); } },
      { id: 'safe', seconds: 6, card: { kind: 'statement', lines: ['Each viewer connects', 'to nothing at all.'], bits: ['🔒'] } },
    ],
    learned: ['A gallery from a folder', 'Search, grid or list', 'A link to every viewer'] },

  { id: 'H05', title: 'Simplify a model for a lesson', lessons: ['8.5'], zoom: 1.25, documentFile: 'tests/fixtures/simplify/profit-plan.fmide',
    hook: { lines: ['Teaching step by step?', 'Show only what they’ve learned.'], bits: ['✂', 'Units', '0…10'] },
    scenes: [
      { id: 'open', seconds: 12, captions: [{ at: 0, text: 'File → Simplify for Inputs…: choose Units, 0 to 10.' }],
        act: async (h) => {
          await h.command('simplifyForInputs');
          const box = dialog(h); await box.waitFor();
          const pick = box.locator('.sim-pick').first();
          if(await pick.count()){ await h.spot(pick); await pick.selectOption({ index: 1 }).catch(() => {}); }
          await h.wait(1500);
        } },
      { id: 'work', seconds: 12, captions: [{ at: 0, text: 'Work out: what Units moves stays; the rest goes.' }],
        act: async (h) => { const b = dialog(h).locator('button', { hasText: /Work out/ }).first(); if(await b.count()) await h.click(b); await h.wait(3500); } },
      { id: 'copy', seconds: 10, captions: [{ at: 0, text: 'Open the copy: checked against the full model.' }],
        act: async (h) => { const b = dialog(h).locator('.sim-open').first(); if(await b.count()) await h.click(b); const ok = h.page.locator('.modal-box button.danger'); if(await ok.count()) await h.click(ok.first()); await h.wait(2500); } },
      { id: 'fixed', seconds: 7, card: { kind: 'points', title: 'What stays', lines: ['What Units moves, with its formulas', 'Fixed numbers for what it still reads', 'Zeros and × −1 folded away'] } },
      { id: 'viewer', seconds: 6, card: { kind: 'statement', lines: ['Or tick Simplify to the sliders', 'when you make a viewer.'], bits: ['🖼'] } },
    ],
    learned: ['Simplify for Inputs makes a copy', 'Only what the inputs move', 'Checked against the full model'] },
];

module.exports = { EPISODES };
