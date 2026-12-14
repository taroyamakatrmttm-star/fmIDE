// =====================================================================================
// The video links in ExcelExporter's Help (build step 10, phase H4c; docs/step10-help.md).
// Copyright 2026 Taro Yamaka. All rights reserved — part of ExcelExporter, under its licence
// (LICENSING.md), like the help text beside it (excel-help.js).
// =====================================================================================
// Plain data. The videos are section F of the fmIDE video course on YouTube (tools/course.js),
// linked from the Help topics they teach. Only an episode's 11-character YouTube id is kept,
// never a whole address (videoAddress() in src/shared/help-panel.js makes it); a link opens in a
// new tab when the person clicks it, and ExcelExporter never loads anything from YouTube.
//
//   EXCEL_COURSE_VIDEOS — section F's episodes: { title, id }; id is '' until the episode is
//                         public (its links stay hidden till then). Written by
//                         tools/video-links.js between the two "video table" lines.
//   EXCEL_VIDEO_LINKS   — which episodes each Help topic (excel-help.js) links, most useful first.
// Test group 104 checks them, as it checks fmIDE's (src/help/videos.js).
const EXCEL_COURSE_VIDEOS = {
// video table: begin
  F01: { title: 'Your first workbook', id: 'clw7B9Qcgjw' },
  F02: { title: 'Finding your way in ExcelExporter', id: 'BuN9RTYv_aw' },
  F03: { title: 'Tabs, rows and the Tree', id: 'iaXDF0XXV2s' },
  F04: { title: 'Where Excel would differ', id: 'H-6Ze0fIn_M' },
  F05: { title: 'Functions and if, round, choose in Excel', id: '0s23XQ7jX1Y' },
  F06: { title: 'The Inputs tab', id: 'XPRihqv1WOY' },
  F07: { title: 'Scenarios and Global Cases', id: 'DE_SSQlx6oU' },
  F08: { title: 'Blocks in the workbook', id: 'Ad0tWgX-Bak' },
  F09: { title: 'The Excel look', id: 'n3Zm-5_Ebk4' },
  F10: { title: 'Layouts that are remembered', id: 'cnzYkRAKYpI' },
  F11: { title: 'Tornado and Spider in Excel', id: 'bhojOz3eGx4' },
  F12: { title: 'fmGraph boards in Excel', id: '_6PFQMWsRjs' },
  F13: { title: 'The workbook from your phone', id: 'ZABK4bbX720' },
  F14: { title: 'Import an Excel model', id: 'n11v4xAHlB0' },
  F15: { title: 'What the import builds, and the check', id: '8fTFDrJ3hJ4' },
  F16: { title: 'Save for fmIDE and carry on', id: 'XwrgG1Cu0pE' },
  F17: { title: 'Actuals, forecasts and long sheets', id: 'yknql44td6Y' },
  F18: { title: 'The round trip', id: 'jRJS_HQo_a8' },
  F19: { title: 'Import safely: limits and fixes', id: 'fJaAeaIbxSA' },
// video table: end
};

const EXCEL_VIDEO_LINKS = {
  'what-is-excelexporter': ['F01', 'F02'],
  'load-model': ['F01'],
  'generate': ['F02'],
  'tabs': ['F03'],
  'rows': ['F03'],
  'tree-view': ['F03', 'F09'],
  'differences': ['F04', 'F05'],
  'inputs-tab': ['F06', 'F07'],
  'scenarios': ['F07', 'F06'],
  'blocks': ['F08'],
  'module-layouts': ['F08', 'F10'],
  'formats': ['F09', 'F18'],
  'remembered': ['F10'],
  'template-layouts': ['F10'],
  'sensitivity': ['F11'],
  'fmgraph-in-excel': ['F12'],
  'fmgraph-scenarios': ['F12'],
  'fmgraph-dashboard': ['F12'],
  'fmgraph-charts': ['F12'],
  'phone': ['F13'],
  'import-excel': ['F14', 'F15', 'F16', 'F17', 'F18', 'F19'],
  'back-to-fmide': ['F16'],
};
