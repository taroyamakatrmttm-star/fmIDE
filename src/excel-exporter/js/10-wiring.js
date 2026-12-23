// ============================================================
// Wiring
// ============================================================
// A file that is too large or nested too deep is refused first (FILE_LIMITS, shared).
function parseFileText(text){
  const tooBig = fileTextProblem(text);
  if(tooBig) return { error: tooBig };
  let parsed;
  try{ parsed = JSON.parse(text); }
  catch(err){ return { error: 'That is not valid JSON.' }; }
  const shape = fileDataProblem(parsed);
  return shape ? { error: shape } : { parsed };
}
// `label` names it in messages; `name`, shown in the top bar, defaults to it.
async function tryLoad(jsonText, label, name){
  const { parsed, error } = parseFileText(jsonText);
  if(error){ setStatus($('loadStatus'), error, 'err'); return; }
  // A board file dropped on the page: its scenarios, for the model shown (09i).
  if(parsed && parsed.kind === GRAPH_BOARD_KIND){
    if(model && mapping){ importGraphBoardsText(jsonText, label); return; }
    setStatus($('loadStatus'), 'That is an fmGraph boards file: open its model first, then File → Import fmGraph boards….', 'err');
    return;
  }
  const r = readKnownFile(parsed, ['system', 'fmIDE-workspace']);
  if(r.error){ setStatus($('loadStatus'), r.error, 'err'); return; }
  if(!(await confirmNewerFile(r))){ setStatus($('loadStatus'), 'Not loaded.', 'info'); return; }
  try{
    await loadModel(r.data);
    currentModelLabel = name || label; // only once it has loaded: a file that fails leaves the name as it was
    modelFromFmide = false;            // 09f-from-fmide.js sets it back for fmIDE's model
    syncPageState();
    setStatus($('genStatus'), '', null); // a message about the last model's workbook
    setStatus($('loadStatus'), `Loaded ${label} — ${model.canvases.length} canvas${model.canvases.length === 1 ? '' : 'es'}, ${model.periods.length} periods.` +
      (modelGraphBoards ? ' It has fmGraph boards: Layout → Use fmGraph boards….' : '') +
      (layoutReplacedRemembered ? ' Its Excel layout came with it, in place of the one this browser remembered (Layout → Use This Browser\'s Layout to go back).'
        : layoutFromDocument ? ' Its Excel layout came with it.' : ''), 'ok');
  }catch(err){
    setStatus($('loadStatus'), 'Could not read that as an fmIDE system export: ' + err.message, 'err');
  }
}

$('dropZone').addEventListener('click', () => $('fileInput').click());
$('dropZone').addEventListener('dragover', (ev) => { ev.preventDefault(); $('dropZone').classList.add('drag'); });
$('dropZone').addEventListener('dragleave', () => $('dropZone').classList.remove('drag'));
$('dropZone').addEventListener('drop', (ev) => {
  ev.preventDefault(); $('dropZone').classList.remove('drag');
  const file = ev.dataTransfer.files[0];
  if(file) readFile(file);
});
// build:include shared/file-picker.js
// On an iPhone or iPad a .fmide could not be picked at all (src/shared/file-picker.js).
letAnyFileBePicked([$('fileInput')]);
$('fileInput').addEventListener('change', () => {
  const file = $('fileInput').files[0];
  if(file) readFile(file);
  $('fileInput').value = ''; // lets the same file be picked again (browsers skip 'change' for an unchanged value)
});
function readFile(file){
  if(/\.xls[xm]?$/i.test(file.name || '')){ importExcelFile(file); return; } // an Excel workbook: 09k
  const reader = new FileReader();
  reader.onload = () => tryLoad(reader.result, file.name);
  reader.onerror = () => setStatus($('loadStatus'), 'Could not read that file.', 'err');
  reader.readAsText(file);
}

$('btnLoadSample').addEventListener('click', () => tryLoad(JSON.stringify(sampleModel()), 'the sample model', 'Sample model'));
$('btnTogglePaste').addEventListener('click', () => openPasteDialog());
$('btnLoadPasted').addEventListener('click', () => { const text = $('pasteArea').value; closePasteDialog(); tryLoad(text, 'pasted JSON', 'Pasted model'); });
$('dropZone').addEventListener('keydown', (ev) => { if(ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); $('fileInput').click(); } });

$('cfgPeriodHeaders').addEventListener('change', () => { mapping.cfg.periodHeaders = $('cfgPeriodHeaders').value === 'count' ? 'count' : 'model'; syncPeriodHeaderFields(); saveMapping(); });
$('cfgStartLabel').addEventListener('change', () => { mapping.cfg.startLabel = $('cfgStartLabel').value; saveMapping(); });
$('cfgFrequency').addEventListener('change', () => { mapping.cfg.frequency = $('cfgFrequency').value; saveMapping(); });
$('cfgFallbackFormat').addEventListener('change', () => { mapping.cfg.fallbackFormat = $('cfgFallbackFormat').value; saveMapping(); });
$('cfgFileName').addEventListener('change', () => { mapping.cfg.fileName = $('cfgFileName').value; saveMapping(); });
$('cfgFreezePanes').addEventListener('change', () => { mapping.cfg.freezePanes = $('cfgFreezePanes').checked; saveMapping(); });
$('cfgNegBrackets').addEventListener('change', () => { mapping.cfg.negativesInBrackets = $('cfgNegBrackets').checked; saveMapping(); });

$('btnAddTab').addEventListener('click', () => {
  const n = mapping.tabs.length + 1;
  mapping.tabs.push({ id: 'tab_custom_' + Date.now(), name: 'Sheet' + n, order: mapping.tabs.length });
  saveMapping(); renderTabs(); renderRows(); renderCustomRows(); renderBulkBar();
});

$('btnAddCustomRow').addEventListener('click', addCustomRow);
$('viewByCanvas').addEventListener('click', () => setRowView('canvas'));
$('viewByTab').addEventListener('click', () => setRowView('tab'));
$('viewByTree').addEventListener('click', () => setRowView('tree'));
$('btnTreeCollapseAll').addEventListener('click', () => setAllTreeTabsCollapsed(true));
$('btnTreeExpandAll').addEventListener('click', () => setAllTreeTabsCollapsed(false));
setRowView('tree'); // the Tree is the main row editor

$('cfgInputsEnabled').addEventListener('change', () => setInputsEnabled($('cfgInputsEnabled').checked));
$('cfgInputsName').addEventListener('change', () => setInputsTabName($('cfgInputsName').value));
$('cfgInputsGroup').addEventListener('change', applyInputsLayoutSetting);
$('cfgInputsOrder').addEventListener('change', applyInputsLayoutSetting);
$('btnInputsRelayout').addEventListener('click', applyInputsLayoutSetting);
$('cfgInputsCases').addEventListener('change', () => {
  inputsCfg().globalCases = Math.max(0, Math.min(MAX_CASES, Math.round(Number($('cfgInputsCases').value)) || 0));
  $('cfgInputsCases').value = inputsCfg().globalCases;
  saveMapping();
});
$('cfgInputsScenarios').addEventListener('change', () => {
  inputsCfg().defaultScenarios = Math.max(2, Math.min(MAX_SCENARIOS, Math.round(Number($('cfgInputsScenarios').value)) || 3));
  $('cfgInputsScenarios').value = inputsCfg().defaultScenarios;
  saveMapping();
});

$('sortMethod').addEventListener('change', () => { mapping.cfg.sortMethod = $('sortMethod').value; saveMapping(); refreshSortControls(); });
$('sortWithin').addEventListener('change', () => { mapping.cfg.sortWithin = $('sortWithin').value; saveMapping(); });
$('btnApplySort').addEventListener('click', () => applyRowSort($('sortMethod').value, $('sortWithin').value, $('sortScope').value));

$('cfgSectionsEnabled').addEventListener('change', () => setSectionsEnabled($('cfgSectionsEnabled').checked));

$('btnGenerate').addEventListener('click', () => {
  try{
    const built = generateWorkbook();
    const notes = graphScenarioNotes().concat(graphSliderNotes(), graphChartNotes()); // fmGraph's scenarios past a cut-off, or not moved (09i); the sliders' and charts' (09j)
    // An imported model: the workbook recalculated against the original (09k).
    const trip = importRoundTripAfter(built.wb);
    if(trip) notes.push(trip.text);
    setStatus($('genStatus'), 'Workbook generated — check your downloads.' + (notes.length ? ' ' + notes.join(' ') : ''), trip && trip.kind === 'warn' ? 'warn' : 'ok');
  }catch(err){
    setStatus($('genStatus'), 'Could not generate the workbook: ' + err.message, 'err');
  }
});

$('btnExportMapping').addEventListener('click', () => {
  const out = mappingFileData();
  const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'excelexporter-mapping.json'; a.click();
  URL.revokeObjectURL(url);
});
$('btnImportMapping').addEventListener('click', () => $('mappingFileInput').click());
$('mappingFileInput').addEventListener('change', () => {
  const file = $('mappingFileInput').files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    const { parsed, error } = parseFileText(reader.result);
    if(error){ setStatus($('genStatus'), error, 'err'); return; }
    const r = readKnownFile(parsed, ['fmIDE-excel-mapping']);
    if(r.error){ setStatus($('genStatus'), r.error, 'err'); return; }
    if(!(await confirmNewerFile(r))){ setStatus($('genStatus'), 'Mapping not imported.', 'info'); return; }
    try{
      const imported = r.data;
      if(!Array.isArray(imported.tabs) || !Array.isArray(imported.rows)) throw new Error('missing tabs/rows');
      delete imported.kind; delete imported.version; // file envelope, not part of the mapping itself
      mapping = imported;
      reconcileMapping();
      layOutNewCanvasTabs(); // a canvas the file's layout didn't know gets its tab laid out
      saveMapping();
      renderAll();
      setStatus($('genStatus'), 'Mapping imported.', 'ok');
    }catch(err){ setStatus($('genStatus'), 'That does not look like a mapping JSON file.', 'err'); }
  };
  reader.readAsText(file);
  $('mappingFileInput').value = '';
});

// In-page confirm dialog (native confirm() is silently blocked in sandboxed frames).
// Resolves true on OK, false on Cancel / Escape / backdrop click.
function showConfirm(title, message, okLabel){
  return new Promise(resolve => {
    const modal = $('confirmModal');
    $('confirmTitle').textContent = title;
    $('confirmMessage').textContent = message;
    $('confirmOk').textContent = okLabel || 'OK';
    const close = (result) => {
      modal.classList.add('hidden');
      $('confirmOk').removeEventListener('click', onOk);
      $('confirmCancel').removeEventListener('click', onCancel);
      modal.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey, true);
      resolve(result);
    };
    const onOk = () => close(true);
    const onCancel = () => close(false);
    const onBackdrop = (ev) => { if(ev.target === modal) close(false); };
    const onKey = (ev) => { if(ev.key === 'Escape'){ ev.preventDefault(); close(false); } };
    $('confirmOk').addEventListener('click', onOk);
    $('confirmCancel').addEventListener('click', onCancel);
    modal.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey, true);
    modal.classList.remove('hidden');
    $('confirmCancel').focus();
  });
}

// Discard the saved mapping for the currently loaded model and rebuild the default —
// exactly what loadModel() produces for a model that has never been seen before.
// Deliberately does NOT save afterwards (same as a first load): the next real edit saves.
async function resetMappingToDefaults(){
  if(!model) return;
  mappingUnsaved = false; mappingWriteGen++; // nothing to write until the next real edit, hiding the page included
  try{ await layoutStore.remove(mappingKey); }catch(err){ /* ignore */ }
  mapping = buildDefaultMapping(model);
  reconcileMapping();
  sortNewLayout();
  applyModuleLayouts(); // a new layout starts from the modules' remembered layouts
  resetModuleBaselines();
  renderAll();
}

$('btnResetMapping').addEventListener('click', async () => {
  if(!model) return;
  const ok = await showConfirm(
    'Reset mapping to defaults?',
    'This discards every tab, row order, label, custom row, Include/Constant choice and export setting you have made for this model, and rebuilds the default layout (a module\'s tab starts from the layout remembered for that module). This cannot be undone — use "Export Mapping JSON" first if you might want it back.',
    'Reset Mapping'
  );
  if(!ok) return;
  await resetMappingToDefaults();
  setStatus($('genStatus'), 'Mapping reset to defaults.', 'ok');
});

$('btnUseKeptLayout').addEventListener('click', async () => {
  if(!model || !layoutKeptAside) return;
  const ok = await showConfirm(
    'Use this browser\'s layout?',
    'This replaces the layout shown now (the one the document brought) with the one this browser remembered before. With fmIDE\'s model, fmIDE\'s document takes it too.',
    'Use It'
  );
  if(!ok) return;
  if(useLayoutKeptAside()) setStatus($('genStatus'), 'This browser\'s layout is back.', 'ok');
});

// A write started only while the page unloads may not finish, so save when it is hidden —
// only while a change is unsaved (writeMappingIfUnsaved, 04-file-formats.js).
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden') writeMappingIfUnsaved(); });

// Every colour box opens a grid of ready colours, the Excel style's and rows' colours among them
// (the owner's request of 27 October 2026).
// build:include shared/colour-grid.js
installColourGrid({ inUse: () => coloursIn([excelStyle, mapping ? mapping.rows : []]) });

// On the published site (the service worker already runs this page; fmIDE registers it):
// say when a new version is ready. The layout is saved first; the model file is not kept.
// build:include shared/update-notice.js
watchForUpdates({
  appName: 'ExcelExporter',
  note: 'Your layout is kept; load your file again after reloading.',
  beforeReload: () => writeMappingIfUnsaved(),
});

$('btnClearAll').addEventListener('click', () => {
  model = null; useModelIR(null); mapping = null; mappingKey = null;
  canvasModules = {}; moduleBaselines = {}; moduleLayoutsApplied = []; templateLayouts = {}; tabLayoutFromTemplate = {};
  modelGraphBoards = null; graphPlanCache = null;
  layoutKeptAside = null; layoutReplacedRemembered = false;
  $('fileInput').value = '';
  $('afterLoad').classList.add('hidden');
  $('pasteArea').value = '';
  ['loadStatus', 'genStatus', 'moduleLayoutsStatus'].forEach(id => setStatus($(id), '', null));
  $('differencesPanel').classList.add('hidden');
  syncPageState();
});

syncPageState();

})();
