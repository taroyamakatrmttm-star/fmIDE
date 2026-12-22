// ============================================================
// File formats — the two kinds ExcelExporter reads from fmIDE (system, workspace; their
// versions and upgrades are shared with fmIDE in src/shared/file-formats.js) plus its own
// mapping file. Every loaded file goes through
// readKnownFile(): it identifies the kind (older files by shape), says plainly when a
// file is the wrong kind and where it belongs, upgrades older versions step by step,
// and flags a file from a NEWER app version so the user can choose to open it anyway.
// ============================================================
// build:include shared/file-formats.js
const FILE_FORMATS = {
  'system':              { current: SHARED_FILE_VERSIONS['system'], label: 'fmIDE system' },
  'fmIDE-workspace':     { current: SHARED_FILE_VERSIONS['fmIDE-workspace'], label: 'fmIDE workspace' },
  // v3: the Tornado and Spider's settings, `cfg.sensitivity` (step 16); v4: `cfg.graph`, what
  // Use fmGraph boards… copied (step 19 B2); v5: several analyses, `cfg.sensitivities` (step 19 B3);
  // v6: an analysis's `origin` ("fmGraph") and an input's `show: false` (step 19 B3b);
  // v7: the Dashboard's sliders, `cfg.graph.sliders` (step 19 B4).
  // v8: the Dashboard's charts, `cfg.graph.charts` (step 19 B5); v9: a chart there may be a
  // lines chart, `kind: 'lines'` (fmGraph's lines chart, board file 10); v10: a row's own
  // format may carry Excel's own number format code, `style.excelFormat`; v11: a Dashboard chart
  // may be fmGraph's Free chart, `kind: 'free'` with its `pieces` (phase F3); v12: readable
  // workbooks — `cfg.freezePanes` (on unless false), `cfg.negativesInBrackets`, and a row's own
  // format may be layered over its role's look (`style.layer`); v13: `cfg.periodHeaders`, the
  // columns headed by the model's period names ('model') or counted from the start label ('count').
  'fmIDE-excel-mapping': { current: 13, label: 'ExcelExporter mapping file' },
  // The person's own Excel style (step 11a): how every cell looks, by role; v2: `shade`, where a
  // value row's look goes ('values' or 'row').
  'fmIDE-excel-style':   { current: 2, label: 'ExcelExporter Excel style file' },
  // The layouts remembered per module (step 11b); v2: a module's block instances' layout, `instance` (step 11d).
  'fmIDE-excel-module-layouts': { current: 2, label: 'ExcelExporter module layouts file' }
};
// `cfg.periodHeaders` for a layout saved before mapping file 13: the model's names when its
// start label is still the untouched default (2027, Annual), else counting as it did.
function periodHeadersFor(cfg){
  const start = typeof cfg.startLabel === 'string' ? cfg.startLabel.trim() : (cfg.startLabel === undefined ? '2027' : '');
  const freq = cfg.frequency === undefined ? 'annual' : cfg.frequency;
  return start === '2027' && freq === 'annual' ? 'model' : 'count';
}
// Kinds that are fmIDE files but not something ExcelExporter reads — say where they belong.
const OTHER_FMIDE_KINDS = {
  'module': 'an fmIDE module (one canvas). ExcelExporter needs the whole model: in fmIDE use File → Save System or Export Workspace',
  'fmIDE-templates': 'an fmIDE templates file — import it in fmIDE',
  'fmIDE-format-presets': 'an fmIDE format presets file — import it in fmIDE (a workspace or system export already carries your formats)',
  'fmIDE-shortcuts': 'an fmIDE shortcuts file — import it in fmIDE',
  'fmIDE-macros': 'an fmIDE macros file — import it in fmIDE',
  'fmIDE-functions': 'an fmIDE functions file — import it in fmIDE (a system or workspace export already carries the functions its model uses)',
  'fmIDE-preferences': 'an fmIDE preferences file (shortcuts, ribbon and KeyTips) — import it in fmIDE with File → Import Preferences',
  'fmIDE-library-pack': 'an fmIDE library pack (templates and functions to share) — open it in fmIDE with File → Open Library Pack'
};
// The mapping file's upgrades. v2: any row may carry its own format (`style`) and an
// `indent`; a v1 file has neither, so it reads as it is. v3: `cfg.sensitivity` (the
// Tornado and Spider, step 16); a v2 file has none (off), so it too reads as it is. v4: `cfg.graph`
// (fmGraph's scenarios, step 19 B2); a v3 file has none, so it reads as it is. v5: `cfg.sensitivities`,
// several analyses (step 19 B3); a v4 file's one `cfg.sensitivity` becomes the first, named
// "Sensitivity", and stays as it is (the copy an older ExcelExporter reads). The module layouts file's v2 adds
// `instance` (step 11d); a v1 file has none, so it too reads as it is.
const FILE_MIGRATIONS = Object.assign({}, SHARED_FILE_MIGRATIONS, {
  'fmIDE-excel-mapping': { 1: (d) => { d.version = 2; return d; }, 2: (d) => { d.version = 3; return d; }, 3: (d) => { d.version = 4; return d; },
    4: (d) => {
      if(d.cfg && typeof d.cfg === 'object' && !Array.isArray(d.cfg) && !Array.isArray(d.cfg.sensitivities)){
        const one = d.cfg.sensitivity && typeof d.cfg.sensitivity === 'object' && !Array.isArray(d.cfg.sensitivity) ? d.cfg.sensitivity : {};
        d.cfg.sensitivities = [Object.assign({ name: 'Sensitivity' }, JSON.parse(JSON.stringify(one)))];
      }
      d.version = 5; return d;
    },
    // v6: an analysis made from fmGraph is marked (`origin`) and an input may be hidden
    // (`show: false`, step 19 B3b); a v5 file has neither, so it reads as it is.
    5: (d) => { d.version = 6; return d; },
    // v7: the sliders Use fmGraph boards… copied for the Dashboard (`cfg.graph.sliders`, step 19
    // B4); a v6 file has none, so it reads as it is.
    6: (d) => { d.version = 7; return d; },
    // v8: the charts Use fmGraph boards… copied for the Dashboard (`cfg.graph.charts`, step 19
    // B5); a v7 file has none, so it reads as it is.
    7: (d) => { d.version = 8; return d; },
    // v9: a Dashboard chart may be a lines chart (`kind: 'lines'`); a v8 file has none, so it
    // reads as it is.
    8: (d) => { d.version = 9; return d; },
    // v10: a row's own format may carry Excel's own number format code (`style.excelFormat`,
    // cleanExcelNumberFormat); a v9 file has none, so it reads as it is.
    9: (d) => { d.version = 10; return d; },
    // v11: a Dashboard chart may be fmGraph's Free chart (`kind: 'free'`, its `pieces`, each
    // part's `piece`; phase F3); a v10 file has none, so it reads as it is.
    10: (d) => { d.version = 11; return d; },
    // v12: frozen panes (`cfg.freezePanes`, on when left out), negatives in brackets
    // (`cfg.negativesInBrackets`, off when left out) and layered row formats (`style.layer`); a
    // v11 file has none of the last two, so it reads as it is — its row formats still replace
    // the role's look, as they did.
    11: (d) => { d.version = 12; return d; },
    // v13: `cfg.periodHeaders`. A v12 layout still on the untouched start label (2027, Annual)
    // takes the model's period names; one whose start label or frequency was changed keeps
    // counting, so its workbook doesn't change (the owner's choice, "Switch all", 22 December 2026).
    12: (d) => {
      if(d.cfg && typeof d.cfg === 'object' && !Array.isArray(d.cfg) && d.cfg.periodHeaders !== 'model' && d.cfg.periodHeaders !== 'count')
        d.cfg.periodHeaders = periodHeadersFor(d.cfg);
      d.version = 13; return d;
    } },
  // v2: `shade`. A v1 style shaded whole rows, so it keeps doing so.
  'fmIDE-excel-style': { 1: (d) => { d.shade = 'row'; d.version = 2; return d; } },
  'fmIDE-excel-module-layouts': { 1: (d) => { d.version = 2; return d; } }
});
// Returns { error } or { kind, data (migrated copy), fromVersion, newer, newerParts }.
function readKnownFile(raw, accept){
  if(!raw || typeof raw !== 'object') return { error: "That file doesn't contain fmIDE data." };
  const kind = inferFileKind(raw);
  if(!kind || !FILE_FORMATS[kind]){
    if(OTHER_FMIDE_KINDS[kind]) return { error: 'That is ' + OTHER_FMIDE_KINDS[kind] + '.' };
    return { error: "That file isn't an fmIDE file this version recognises" + (kind ? ' (kind "' + String(kind).slice(0, 40) + '")' : '') + '.' };
  }
  if(!accept.includes(kind)){
    return { error: 'That is an ' + FILE_FORMATS[kind].label + ', not ' + accept.map(k => 'an ' + FILE_FORMATS[k].label).join(' or ') + '.' +
      (kind === 'fmIDE-excel-mapping' ? ' Use "Import Mapping JSON" after loading the model.'
        : kind === 'fmIDE-excel-style' ? ' Use "Import Excel Style" in section 2 after loading a model.'
        : kind === 'fmIDE-excel-module-layouts' ? ' Use "Import Module Layouts" in section 3 after loading a model.'
        : ' Load it with the file picker in section 1.') };
  }
  const data = JSON.parse(JSON.stringify(raw));
  const { fromVersion: version, newer } = upgradeFileData(data, kind, FILE_FORMATS, FILE_MIGRATIONS);
  const newerParts = [];
  if(kind === 'fmIDE-workspace' && data.system){
    const r = readKnownFile(data.system, ['system']);
    if(r.error) return { error: "The workspace's system is unreadable: " + r.error };
    data.system = r.data;
    if(r.newer) newerParts.push('its system (format version ' + r.fromVersion + ')');
  }
  return { kind, data, fromVersion: version, newer, newerParts };
}
// A newer-format file: ask before a best-effort open. Resolves true to go ahead.
function confirmNewerFile(r){
  if(!r.newer && !r.newerParts.length) return Promise.resolve(true);
  const fmt = FILE_FORMATS[r.kind];
  const what = r.newer ? 'This ' + fmt.label + ' (format version ' + r.fromVersion + '; this ExcelExporter reads up to version ' + fmt.current + ')'
                       : 'Part of this ' + fmt.label + ' — ' + r.newerParts.join(', ') + ' —';
  return showConfirm('Saved by a newer version',
    what + ' was saved by a newer version of fmIDE / ExcelExporter. Updating is the safe option. Open it anyway? Anything the newer version added may be ignored.',
    'Open Anyway');
}

// A document's Excel layout (`excelLayout`, an fmIDE-excel-mapping file) as a layout, or null:
// the file's kind and version checked and upgraded (readKnownFile; a newer one is used as far
// as it goes), its tabs and rows lists there; reconcileMapping checks the rest against the model.
let layoutFromDocument = false; // the layout shown came from the document (the load message says so)
function documentLayout(m){
  if(!m || m.kind !== 'fmIDE-workspace' || !m.excelLayout || typeof m.excelLayout !== 'object') return null;
  const r = readKnownFile(m.excelLayout, ['fmIDE-excel-mapping']);
  if(r.error || !Array.isArray(r.data.tabs) || !Array.isArray(r.data.rows) || !r.data.cfg || typeof r.data.cfg !== 'object') return null;
  delete r.data.kind; delete r.data.version;
  return r.data;
}
// The layout as a mapping file (Export Mapping, Save for fmIDE, and what goes back to fmIDE).
function mappingFileData(){
  syncSensitivityCopy(); // the first analysis, as an older ExcelExporter reads it (09g)
  const out = Object.assign({ kind: 'fmIDE-excel-mapping', version: FILE_FORMATS['fmIDE-excel-mapping'].current }, JSON.parse(JSON.stringify(mapping)));
  out.kind = 'fmIDE-excel-mapping'; out.version = FILE_FORMATS['fmIDE-excel-mapping'].current;
  return out;
}

// Asynchronous: it waits for the saved layout (IndexedDB) before showing the model.
async function loadModel(m){
  let systemData = m, formatPresets = [];
  if(m && m.kind === 'fmIDE-workspace' && m.system){
    systemData = m.system;
    if(Array.isArray(m.formatPresets)) formatPresets = m.formatPresets;
  }
  // fmIDE's system export carries the format presets / roles too
  if(!formatPresets.length && systemData && Array.isArray(systemData.formatPresets)) formatPresets = systemData.formatPresets;
  if(!systemData || !Array.isArray(systemData.canvases) || systemData.canvases.length === 0){
    throw new Error('Expected a system export (or a workspace export containing one) with a non-empty "canvases" array.');
  }
  const periods = Array.isArray(systemData.periods) && systemData.periods.length ? systemData.periods : ['Period 1'];
  // The calculation, read once (the shared IR). Its canvases — with the plug-to-socket
  // links worked out from the names, not taken from the file — are what the layout lists.
  const ir = compileModel({ periods, canvases: systemData.canvases, functions: systemData.functions });
  const loaded = { periods, canvases: ir.order.map(c => c.raw), formatPresets };
  // The saved layout's key leaves out the automatic links (fmIDE gives them new ids each
  // time it redraws them); a layout saved under the older key, which counted them, is
  // still found.
  const key = signatureOf(systemData, true);
  let restored = null, rememberedText = null;
  await excelStyleLoaded; // the person's Excel style, read from this browser once
  await moduleLayoutsLoaded; // and the layouts remembered per module (04b-module-layouts.js)
  try{
    await layoutsMigrated;
    let raw = await layoutStore.get(key);
    if(!(typeof raw === 'string' && raw)){
      const older = signatureOf(systemData, false);
      if(older !== key) raw = await layoutStore.get(older);
    }
    if(typeof raw === 'string' && raw){ restored = JSON.parse(raw); rememberedText = raw; }
  }catch(err){ restored = null; rememberedText = null; }
  // The layout the document carries (workspace v13, `excelLayout`; a .fmide that Save for
  // fmIDE wrote, or fmIDE sent), read as Import Mapping reads a file, wins over the one this
  // browser remembers (the owner's decision, 1 November 2026) and becomes the remembered one.
  // A different one remembered before is kept aside (keepLayoutAside), never deleted:
  // Layout → Use This Browser's Layout brings it back.
  layoutFromDocument = false; layoutReplacedRemembered = false;
  mappingUnsaved = false; mappingWriteGen++; // a write still under way for the last model clears nothing now
  const fromDocument = documentLayout(m);
  if(fromDocument){
    layoutFromDocument = true;
    const docText = JSON.stringify(fromDocument);
    const differs = !!rememberedText && !sameLayoutText(rememberedText, docText);
    if(differs){ layoutReplacedRemembered = true; await keepLayoutAside(key, rememberedText); }
    if(!rememberedText || differs){
      try{ await layoutStore.put(key, docText); }catch(err){ onMappingSaveFailed(err); }
    }
    restored = JSON.parse(docText);
  }
  await readLayoutKeptAside(key, restored ? JSON.stringify(restored) : null);
  model = loaded;
  useModelIR(ir);
  canvasModules = readCanvasModules(systemData);
  templateLayouts = readTemplateLayouts(m && m.kind === 'fmIDE-workspace' ? m : null); // step 11c-2
  // Its fmGraph boards, kept as they came: read only by Use fmGraph boards… (04c, 09i).
  modelGraphBoards = m && m.kind === 'fmIDE-workspace' && m.graphBoards && typeof m.graphBoards === 'object' && !Array.isArray(m.graphBoards) ? m.graphBoards : null;
  mappingKey = key;
  mapping = restored || buildDefaultMapping(model);
  // reconcile: drop rows/tabs referencing nodes/canvases no longer present, add rows for new nodes
  reconcileMapping();
  moduleLayoutsApplied = [];
  if(!restored){ sortNewLayout(); applyModuleLayouts(); }
  else layOutNewCanvasTabs(); // a canvas new since the layout was saved
  resetModuleBaselines();
  renderAll();
}

function reconcileMapping(){
  const canvasById = {}; model.canvases.forEach(c => canvasById[c.id] = c);
  const validRowIds = new Set();
  model.canvases.forEach(c => exportableNodesOf(c).forEach(n => validRowIds.add(pathKey([], c.id, n.id))));
  const allInstances = findAllBlockInstances(model);
  allInstances.forEach(({ hostCanvasId, hostNode }) => {
    if(!hostNode.blockDefCanvasId) return;
    collectInstanceRows([], hostCanvasId, hostNode, new Set(), model.periods.length)
      .forEach(u => validRowIds.add(pathKey(u.path, u.canvasId, u.nodeId)));
  });
  mapping.rows = mapping.rows.filter(r => validRowIds.has(r.id));
  mapping.rows.forEach(r => { if(!Array.isArray(r.path)) r.path = []; }); // back-compat: rows saved before block-unpacking existed are all top-level
  if(!Array.isArray(mapping.customRows)) mapping.customRows = []; // back-compat for mappings saved before custom rows existed
  if(!Array.isArray(mapping.inputRows)) mapping.inputRows = [];   // back-compat for mappings saved before the Inputs tab existed
  if(!mapping.cfg.inputsTab) mapping.cfg.inputsTab = { enabled: false, name: 'Inputs', groupBy: 'tab', orderWithin: 'sheet' };
  if(typeof mapping.cfg.sectionsEnabled !== 'boolean') mapping.cfg.sectionsEnabled = true; // back-compat for mappings saved before the section toggle existed
  // Mapping file 12: frozen panes on unless turned off; negatives in brackets off unless on.
  if(typeof mapping.cfg.freezePanes !== 'boolean') mapping.cfg.freezePanes = true;
  if(typeof mapping.cfg.negativesInBrackets !== 'boolean') mapping.cfg.negativesInBrackets = false;
  // Mapping file 13: a layout without `periodHeaders` (kept in this browser before it) is read as
  // the 12 → 13 step reads a file.
  if(mapping.cfg.periodHeaders !== 'model' && mapping.cfg.periodHeaders !== 'count') mapping.cfg.periodHeaders = periodHeadersFor(mapping.cfg);
  const existingIds = new Set(mapping.rows.map(r => r.id));
  // Every canvas has a tab of its own, as a new layout gives it (buildDefaultMapping): a
  // canvas added in fmIDE after this layout was saved gets one now, at the end, named after
  // it. Its rows that an earlier load put on the Inputs tab (the first tab, where new rows
  // went before) move there — a canvas's own row never belongs on the Inputs tab, whose
  // rows are the mirrors in mapping.inputRows.
  newCanvasTabIds = [];
  model.canvases.forEach((c, i) => {
    if(mapping.tabs.some(t => t.id === 'tab_' + c.id)) return;
    const order = mapping.tabs.reduce((n, t) => Math.max(n, typeof t.order === 'number' ? t.order : 0), -1) + 1;
    const tab = { id: 'tab_' + c.id, name: uniqueTabName(c.name || ('Canvas ' + (i + 1)), null).name, order };
    mapping.tabs.push(tab);
    newCanvasTabIds.push(tab.id);
    mapping.rows.forEach(r => {
      if(r.canvasId === c.id && !(r.path && r.path.length) && r.tabId === INPUTS_TAB_ID) r.tabId = tab.id;
    });
  });
  model.canvases.forEach(c => {
    const tabForCanvas = mapping.tabs.find(t => t.id === 'tab_' + c.id);
    exportableNodesOf(c).forEach((n, i) => {
      const id = pathKey([], c.id, n.id);
      if(!existingIds.has(id)){
        const section = classifyNode(c, n);
        mapping.rows.push({
          id, canvasId: c.id, nodeId: n.id, path: [],
          tabId: tabForCanvas.id,
          section, order: 1000 + i, label: nodeDisplayName(canvasById, n), include: true, inlineConstant: false
        });
      }
    });
  });
  // Back-fill a default tab + rows for any block instance that doesn't have one yet
  // (a mapping saved before this feature existed, or a newly-added instance).
  const scratchTabs = mapping.tabs.slice();
  const scratchRows = [];
  buildBlockInstanceTabsAndRows(model, canvasById, scratchTabs, scratchRows);
  scratchTabs.forEach(t => { if(!mapping.tabs.some(mt => mt.id === t.id)) mapping.tabs.push(t); });
  scratchRows.forEach(r => { if(!existingIds.has(r.id)){ mapping.rows.push(r); existingIds.add(r.id); } });
  // drop custom rows pointing at a tab that no longer exists (reassign to first tab instead of losing them)
  const validTabIds = new Set(mapping.tabs.map(t => t.id));
  mapping.customRows.forEach(r => { if(!validTabIds.has(r.tabId) && mapping.tabs[0]) r.tabId = mapping.tabs[0].id; });
  // "Inline as constant" only ever makes sense for a true input (no incoming edge) — if
  // the underlying rectangle has since been wired to a formula (edited in fmIDE, then
  // reloaded here), clear the stale flag so the row goes back to being a normal,
  // edge-driven row instead of silently vanishing from the sheet (combinedRowsFor always
  // excludes an inlineConstant row, so a stale flag on a now-wired node would otherwise
  // leave it with neither a row nor a way for other formulas to reach it).
  mapping.rows.forEach(r => {
    if(!r.inlineConstant) return;
    const c = canvasById[r.canvasId];
    const node = c && c.nodes.find(n => n.id === r.nodeId);
    if(!node || !isInputRectangle(c, node)) r.inlineConstant = false;
  });
  // A row's own format and indent come from a saved layout or a mapping file: checked here.
  [mapping.rows, mapping.customRows, mapping.inputRows].forEach(list => list.forEach(r => {
    if(r.style !== undefined) r.style = cleanRowFormat(r.style);
    if(r.indent !== undefined){ const n = rowIndent(r); if(n) r.indent = n; else delete r.indent; }
  }));
  syncInputMirrors(); // add/drop Inputs-tab rows for inputs that appeared/disappeared in fmIDE
  reconcileSensitivity(); // the Tornado and Spider's settings, checked (09g-sensitivity.js)
  reconcileGraph(); // what Use fmGraph boards… copied, checked (04c-graph-boards.js)
  // Keep both order dimensions clean and fully populated regardless of which one is
  // currently "live" (sectioned `order` vs. flat `flatOrder`, see sectionsEnabled()) —
  // so flipping the toggle later never lands on a row with a stale/missing value in
  // whichever dimension it hasn't been using.
  mapping.tabs.forEach(t => { ensureSectionOrderAll(t.id); ensureFlatOrder(t.id); });
  makeTabNamesUnique();
}

// Excel refuses two sheets of the same name (capitals ignored). Two canvases whose names
// agree in their first 31 characters, or a block canvas and its instance tab, would give
// the same cut name: the later tab is numbered (uniqueSheetNames). Names already unique
// are left exactly as they are. Returns true when a name changed.
function makeTabNamesUnique(){
  const names = uniqueSheetNames(mapping.tabs.map(t => t.name || ''));
  let changed = false;
  mapping.tabs.forEach((t, i) => { if(t.name !== names[i]){ t.name = names[i]; changed = true; } });
  const t = inputsTab();
  if(t && mapping.cfg.inputsTab && mapping.cfg.inputsTab.name !== t.name) mapping.cfg.inputsTab.name = t.name;
  return changed;
}

// The tabs reconcileMapping just made for canvases the saved layout didn't know (ids), so
// they are laid out as a new layout would lay them out: sorted (NEW_LAYOUT_SORT, with
// sections and without), then the module's remembered or template layout, if it has one.
let newCanvasTabIds = [];
function layOutNewCanvasTabs(){
  if(!newCanvasTabIds.length) return;
  const was = mapping.cfg.sectionsEnabled;
  newCanvasTabIds.forEach(tabId => {
    [true, false].forEach(on => { mapping.cfg.sectionsEnabled = on; sortRows(NEW_LAYOUT_SORT[0], NEW_LAYOUT_SORT[1], 'tab:' + tabId); });
  });
  mapping.cfg.sectionsEnabled = was;
  model.canvases.forEach(c => { if(newCanvasTabIds.includes('tab_' + c.id)) applyModuleLayoutFor(c); });
}

// The layout autosaves on every change (and again when the page is hidden). If the browser
// refuses (storage full or unavailable), say so once — the layout still works now, but
// would be gone after a reload unless exported. Clears itself when a save succeeds again.
// Writes are asynchronous; the browser applies them in the order they were made.
let mappingSaveFailing = false;
let layoutHeld = false; // true while a showcase viewer's workbook is made on a lent copy (09l-viewer-workbook.js)
function saveMapping(){
  if(!mappingKey || layoutHeld) return; // a layout lent for a viewer's workbook is never saved (09l)
  graphPlanCache = null; // the fmGraph scenarios' plan follows the layout (09i)
  mappingUnsaved = true;  // until the browser confirms the write below
  layoutStore.requestPersistence(); // once, ever — on the first change, not at start-up
  writeMapping();
  rememberModuleLayouts(); // a module tab that changed is remembered for that module
  sendLayoutToFmideSoon(); // fmIDE's model: its document keeps the layout (09f)
}
// A change not yet confirmed saved (mappingUnsaved): set by saveMapping, cleared when the
// browser confirms the latest write. Hiding the page, going back to fmIDE and reloading for an
// update write again only then (writeMappingIfUnsaved): a change made just before is kept,
// and a layout nobody changed (a fresh load, Reset Mapping to Defaults…) is never written.
let mappingUnsaved = false;
let mappingWriteGen = 0;
function writeMapping(){
  if(!mappingKey) return;
  let text;
  syncSensitivityCopy(); // the first analysis, as an older ExcelExporter reads it (09g)
  try{ text = JSON.stringify(mapping); }
  catch(err){ onMappingSaveFailed(err); return; }
  const gen = ++mappingWriteGen;
  return layoutStore.put(mappingKey, text).then(() => {
    if(gen === mappingWriteGen) mappingUnsaved = false;
    if(mappingSaveFailing){ mappingSaveFailing = false; $('storageWarn').classList.add('hidden'); }
  }, onMappingSaveFailed);
}
function writeMappingIfUnsaved(){
  if(!mappingUnsaved || layoutHeld) return;
  return writeMapping();
}

// ---- the layout kept aside ----
// One per model, `fmide-excelprev-<signature>` (the remembered layout's key with "excelprev"
// for "excelmap"): the layout this browser remembered before a document's replaced it.
// Overwritten only by the next one replaced; never deleted.
let layoutReplacedRemembered = false; // this load's document layout replaced a different remembered one
let layoutKeptAside = null;           // the text kept aside for this model, offered while it differs
function asideKeyOf(key){ return String(key).replace(/^fmide-excelmap-/, 'fmide-excelprev-'); }
// Two layouts' texts the same, whatever the order of their fields.
function sameLayoutText(a, b){
  const canon = (v) => Array.isArray(v) ? v.map(canon)
    : (v && typeof v === 'object') ? Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {}) : v;
  try{ return JSON.stringify(canon(JSON.parse(a))) === JSON.stringify(canon(JSON.parse(b))); }
  catch(err){ return a === b; }
}
async function keepLayoutAside(key, text){
  try{ await layoutStore.put(asideKeyOf(key), text); }catch(err){ onMappingSaveFailed(err); }
}
// The copy kept aside for this model, offered (Layout → Use This Browser's Layout) only while
// it differs from the layout shown at load.
async function readLayoutKeptAside(key, shownText){
  layoutKeptAside = null;
  try{
    const raw = await layoutStore.get(asideKeyOf(key));
    if(typeof raw === 'string' && raw && !(shownText && sameLayoutText(raw, shownText))){
      const data = JSON.parse(raw);
      if(data && typeof data === 'object' && Array.isArray(data.tabs) && Array.isArray(data.rows)) layoutKeptAside = raw;
    }
  }catch(err){ layoutKeptAside = null; }
}
// Layout → Use This Browser's Layout: the layout kept aside, taken as Import Mapping takes a
// file (saved, and sent back to fmIDE's document). The copy stays where it is.
function useLayoutKeptAside(){
  if(!model || !layoutKeptAside) return false;
  let data;
  try{ data = JSON.parse(layoutKeptAside); }catch(err){ return false; }
  if(!data || typeof data !== 'object' || !Array.isArray(data.tabs) || !Array.isArray(data.rows)) return false;
  mapping = data;
  reconcileMapping();
  layOutNewCanvasTabs();
  resetModuleBaselines();
  layoutKeptAside = null;
  layoutReplacedRemembered = false;
  saveMapping();
  renderAll();
  syncPageState();
  return true;
}
function onMappingSaveFailed(err){
  if(mappingSaveFailing) return;
  mappingSaveFailing = true;
  const full = err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014);
  $('storageWarn').textContent = (full ? "Autosave failed: the browser's storage is full." : 'Autosave failed: this browser is not letting ExcelExporter store data.') +
    ' Your layout works for now but will be lost on reload — use "Export Mapping JSON" to keep it.';
  $('storageWarn').classList.remove('hidden');
}


