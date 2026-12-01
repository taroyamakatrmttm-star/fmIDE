// Section B of the video course (tools/course.js): every operator, one episode each, after an
// overview (B01). From the manual's lessons 2.4 and 2.5 and the operator catalogue
// (src/shared/operators.js). Each operator's episode is made from one line of OPERATORS below:
// a small model of its own (inputs with a number per year, 2027–2030) opens ready; the pointer
// takes the operator from the Insert tab, draws its arrows and presses F9; the years go by; a
// card with the catch; then ExcelExporter writes it, and a card shows the real formula from
// that workbook. The numbers in the captions are worked out here by the same calculation fmIDE
// runs (src/shared/ir.js), on the same model, so they can't drift from what is filmed.
'use strict';

const IR = require('../../src/shared/ir.js');

const PERIODS = ['2027', '2028', '2029', '2030'];   // ExcelExporter's first year is 2027 too
const W = 150, H = 64;                              // a rectangle's size on the canvas
const ZOOM = 1.25;

// One line per operator, in the order a person meets them. `inputs`: [name, numbers (one, or
// one per year), unit?]; `ports`: the inputs go to named inputs (if, round…, choose), in order.
const OPERATORS = [
  { op: '+', title: '+ adds them all', says: '+ adds up every input wired in.',
    hook: ['Three costs.', 'One total.'], bits: ['+', 'SUM', '$'],
    inputs: [['Rent', 1200, '$'], ['Wages', [3000, 3100, 3200, 3300], '$'], ['Power', 400, '$']], result: 'Costs',
    catch: ['Any number of inputs.', 'Just draw another arrow.'],
    learned: ['+ adds every input', 'As many arrows as you like', 'Excel: A + B + C'] },
  { op: '−', title: '− takes away, in order', says: '−: the first input minus the others.',
    hook: ['Revenue minus costs.', 'Order matters.'], bits: ['−', '1', '2', 'Profit'],
    inputs: [['Revenue', [5000, 5500, 6000, 6500], '$'], ['Costs', [4600, 4700, 4800, 4900], '$']], result: 'Profit',
    catch: ['Badges 1 and 2', 'say which comes first.'],
    learned: ['− subtracts left to right', 'The badges show the order', 'Excel: A − B'] },
  { op: '×', title: '× multiplies', says: '× multiplies every input together.',
    hook: ['Price × units.', 'Revenue, every year.'], bits: ['×', '$', 'units'],
    inputs: [['Price', 12, '$'], ['Units', [80, 95, 110, 130], 'units']], result: 'Revenue',
    catch: ['Units multiply too:', '$ × units = $·units.'],
    learned: ['× multiplies all its inputs', 'Units are multiplied too', 'Excel: A * B'] },
  { op: '÷', title: '÷ divides', says: '÷: the first input divided by the others.',
    hook: ['Profit ÷ revenue.', 'A margin, every year.'], bits: ['÷', '%', '#DIV/0!'],
    inputs: [['Profit', [400, 800, 1200, 1600], '$'], ['Revenue', [5000, 5500, 6000, 6500], '$']], result: 'Margin',
    catch: ['Divide by 0?', 'An error, just as in Excel.'],
    learned: ['÷ divides left to right', '$ ÷ $ has no unit left', 'Dividing by 0 is an error'] },
  { op: '^', title: '^ raises to a power', says: '^: the first input to the power of the second.',
    hook: ['5% a year,', 'compounded.'], bits: ['^', '1.05', 'n'],
    inputs: [['Growth rate', 1.05], ['Years', [1, 2, 3, 4]]], result: 'Growth factor',
    catch: ['^ 0.5', 'is a square root.'],
    learned: ['^ raises to a power', 'Compounding in one box', 'Excel: A ^ B'] },
  { op: '%', title: '% finds the remainder', says: '%: what is left after dividing.',
    hook: ['Month 13?', 'That’s month 1.'], bits: ['%', 'MOD', '12'],
    inputs: [['Month number', [11, 12, 13, 14]], ['Months a year', 12]], result: 'Month of year',
    catch: ['12 % 12 is 0:', 'a whole number of years.'],
    learned: ['% is the remainder', 'Great for cycles and calendars', 'Excel: MOD(A, B)'] },
  { op: '≤', title: '≤ at most', says: '≤ gives 1 when the first is at most the second.',
    hook: ['Within budget?', 'Yes is 1. No is 0.'], bits: ['≤', '1', '0', 'TRUE'],
    inputs: [['Spend', [80, 100, 120, 90], '$'], ['Budget', 100, '$']], result: 'Within budget',
    catch: ['1 means yes, 0 means no.', 'Feed it into if.'],
    learned: ['Comparisons give 1 or 0', '≤ includes equal', 'Excel: A <= B'] },
  { op: '≥', title: '≥ at least', says: '≥ gives 1 when the first is at least the second.',
    hook: ['Still solvent?', 'Ask ≥.'], bits: ['≥', '0', '1'],
    inputs: [['Cash', [50, 20, 0, -10], '$'], ['Minimum cash', 0, '$']], result: 'Solvent',
    catch: ['Equal counts:', '0 ≥ 0 is 1.'],
    learned: ['≥ includes equal', '1 for yes, 0 for no', 'Excel: A >= B'] },
  { op: '<', title: '< less than', says: '< gives 1 when the first is less than the second.',
    hook: ['Stock running low?', 'Flag it.'], bits: ['<', 'reorder', '10'],
    inputs: [['Stock', [30, 8, 10, 12], 'units'], ['Reorder level', 10, 'units']], result: 'Reorder',
    catch: ['Equal is not less:', '10 < 10 is 0.'],
    learned: ['< leaves out equal', 'A flag in one box', 'Excel: A < B'] },
  { op: '>', title: '> greater than', says: '> gives 1 when the first is greater.',
    hook: ['Beat the target?', 'One box says.'], bits: ['>', '100', '✓'],
    inputs: [['Sales', [90, 110, 130, 100], 'units'], ['Target', 100, 'units']], result: 'Beat target',
    catch: ['100 > 100 is 0.', 'Use ≥ to include it.'],
    learned: ['> leaves out equal', 'Results are 1 or 0', 'Excel: A > B'] },
  { op: '=', title: '= equal', says: '= gives 1 when its inputs are equal.',
    hook: ['Is it year end?', 'Quarter = 4.'], bits: ['=', 'Q4', '1'],
    inputs: [['Quarter', [1, 2, 3, 4]], ['Last quarter', 4]], result: 'Year end',
    catch: ['Tiny rounding differences', 'still count as equal.'],
    learned: ['= compares two numbers', 'Rounding noise is ignored', 'Excel: A = B'] },
  { op: '≠', title: '≠ not equal', says: '≠ gives 1 when its inputs differ.',
    hook: ['Off plan?', 'Spot it at once.'], bits: ['≠', '<>', 'plan'],
    inputs: [['Actual', [100, 105, 100, 98], '$'], ['Plan', 100, '$']], result: 'Off plan',
    catch: ['Excel writes it', 'as <>.'],
    learned: ['≠ flags a difference', 'The opposite of =', 'Excel: A <> B'] },
  { op: 'abs', title: 'abs drops the sign', says: 'abs: how big, without the sign.',
    hook: ['Over or under,', 'how far off?'], bits: ['abs', '−20', '20'],
    inputs: [['Variance', [-20, 15, -5, 30], '$']], result: 'Size of miss',
    catch: ['One input only.', 'Two is an error.'],
    learned: ['abs removes the minus', 'Exactly one input', 'Excel: ABS(A)'] },
  { op: 'min', title: 'min picks the smallest', says: 'min: the smallest of its inputs.',
    hook: ['Sell what you can,', 'not more than you make.'], bits: ['min', 'cap', '100'],
    inputs: [['Demand', [80, 120, 150, 90], 'units'], ['Capacity', 100, 'units']], result: 'Sales',
    catch: ['A cap in one box:', 'min(value, limit).'],
    learned: ['min takes the smallest', 'A cap without an if', 'Excel: MIN(A, B)'] },
  { op: 'max', title: 'max picks the biggest', says: 'max: the largest of its inputs.',
    hook: ['No tax on a loss.', 'Floor it at zero.'], bits: ['max', '0', 'floor'],
    inputs: [['Profit', [-50, 30, 120, -10], '$'], ['Floor', 0, '$']], result: 'Taxable profit',
    catch: ['A floor in one box:', 'max(value, 0).'],
    learned: ['max takes the largest', 'A floor without an if', 'Excel: MAX(A, B)'] },
  { op: 'ave', title: 'ave averages', says: 'ave: the average of its inputs.',
    hook: ['Three months.', 'One average.'], bits: ['ave', 'Σ ÷ n', 'AVERAGE'],
    inputs: [['January', [100, 110, 120, 130], '$'], ['February', [90, 100, 130, 140], '$'], ['March', [110, 120, 110, 150], '$']], result: 'Average month',
    catch: ['Add an input,', 'the average follows.'],
    learned: ['ave adds and divides for you', 'Any number of inputs', 'Excel: AVERAGE(A, B, C)'] },
  { op: 'iferror', title: 'iferror catches errors', says: 'iferror: the first input, or the second on an error.',
    hook: ['No units sold?', 'No #DIV/0!.'], bits: ['iferror', '#DIV/0!', '0'],
    layout: 'iferror', result: 'Price per unit',
    catch: ['Only errors are caught.', 'Good numbers go straight through.'],
    learned: ['iferror replaces an error', 'The second input is the fallback', 'Excel: IFERROR(A, B)'] },
  { op: 'period', title: 'period counts the years', says: 'period: 1, 2, 3… one number per period.',
    hook: ['Which year is this?', 'Just ask.'], bits: ['period', '1', '2', '3', '4'],
    inputs: [], result: 'Year number',
    catch: ['No arrows in.', 'Excel reads the Period # row.'],
    learned: ['period gives 1, 2, 3…', 'It takes no inputs', 'Great with = and if'] },
  { op: 'if', title: 'if chooses', says: 'if: then when the condition holds, else otherwise.', ports: true,
    hook: ['Growth on?', 'Then 120. Else 100.'], bits: ['if', 'then', 'else', 'IF('],
    inputs: [['Growth switch', [0, 1, 1, 0]], ['With growth', 120, 'units'], ['Without', 100, 'units']], result: 'Sales',
    catch: ['Named inputs:', 'condition, then, else.'],
    learned: ['if takes condition, then, else', 'Arrows fill them in order', 'Excel: IF(A, B, C)'] },
  { op: 'and', title: 'and: all of them', says: 'and gives 1 only when every input is not 0.',
    hook: ['Profitable and cash-rich?', 'Pay a dividend.'], bits: ['and', '1', '0'],
    inputs: [['Profitable', [1, 1, 0, 1]], ['Cash ok', [1, 0, 1, 1]]], result: 'Pay dividend',
    catch: ['Any 0', 'makes it 0.'],
    learned: ['and needs every input true', 'Any number of inputs', 'Excel: AND(A, B)'] },
  { op: 'or', title: 'or: any of them', says: 'or gives 1 when any input is not 0.',
    hook: ['Over budget or late?', 'Review it.'], bits: ['or', '1', '0'],
    inputs: [['Over budget', [0, 1, 0, 0]], ['Late', [0, 0, 1, 0]]], result: 'Needs review',
    catch: ['One 1', 'is enough.'],
    learned: ['or needs one input true', 'Any number of inputs', 'Excel: OR(A, B)'] },
  { op: 'not', title: 'not flips it', says: 'not: 1 becomes 0, 0 becomes 1.',
    hook: ['Not year end?', 'Then it’s interim.'], bits: ['not', '1→0', '0→1'],
    inputs: [['Year end', [0, 0, 0, 1]]], result: 'Interim',
    catch: ['One input only.', 'Excel: NOT(A).'],
    learned: ['not flips 1 and 0', 'Exactly one input', 'Excel: NOT(A)'] },
  { op: 'round', title: 'round, as Excel does', says: 'round: the value to so many digits.', ports: true,
    hook: ['12.345 → 12.3', 'and 2.25 → 2.3, like Excel.'], bits: ['round', '0.5', 'ROUND'],
    inputs: [['Value', [12.345, 9.876, 2.25, 7.05]], ['Digits', 1]], result: 'Rounded',
    catch: ['Halves round away from 0,', 'exactly as Excel.'],
    learned: ['round: value and digits', 'Halves go away from zero', 'Excel: ROUND(A, B)'] },
  { op: 'roundup', title: 'roundup: always up', says: 'roundup: away from zero, always.', ports: true,
    hook: ['2.1 boxes?', 'You need 3.'], bits: ['roundup', '⌈x⌉', '3'],
    inputs: [['Boxes needed', [2.1, 3, 4.01, 5.5], 'boxes'], ['Digits', 0]], result: 'Boxes to order',
    catch: ['A whole number', 'is left as it is.'],
    learned: ['roundup never goes down', 'Digits 0: whole numbers', 'Excel: ROUNDUP(A, B)'] },
  { op: 'rounddown', title: 'rounddown: always down', says: 'rounddown: toward zero, always.', ports: true,
    hook: ['5.99 weeks?', 'That’s 5 full weeks.'], bits: ['rounddown', '⌊x⌋', '5'],
    inputs: [['Weeks', [3.9, 4.2, 5.99, 7.5], 'weeks'], ['Digits', 0]], result: 'Full weeks',
    catch: ['Digits −1', 'rounds to tens.'],
    learned: ['rounddown never goes up', 'Negative digits round to tens', 'Excel: ROUNDDOWN(A, B)'] },
  { op: 'ln', title: 'ln, the natural log', says: 'ln: the natural logarithm.',
    hook: ['Growth factors in,', 'log growth out.'], bits: ['ln', 'e', 'log'],
    inputs: [['Growth factor', [1, 1.05, 1.1025, 1.157625]]], result: 'Log growth',
    catch: ['0 or below', 'is an error.'],
    learned: ['ln is the natural log', 'Only above zero', 'Excel: LN(A)'] },
  { op: 'exp', title: 'exp, e to the power', says: 'exp: e raised to the input.',
    hook: ['Continuous growth,', 'in one box.'], bits: ['exp', 'eˣ', '2.718'],
    inputs: [['Rate', [0, 0.05, 0.1, 0.15]]], result: 'Growth factor',
    catch: ['exp and ln', 'undo each other.'],
    learned: ['exp is e to the power', 'The opposite of ln', 'Excel: EXP(A)'] },
  { op: 'sqrt', title: 'sqrt, the square root', says: 'sqrt: the square root.',
    hook: ['An area,', 'and the side of it.'], bits: ['sqrt', '√', '144'],
    inputs: [['Area', [100, 144, 225, 400], 'm²']], result: 'Side',
    catch: ['Below 0', 'is an error.'],
    learned: ['sqrt is the square root', 'Only 0 or above', 'Excel: SQRT(A)'] },
  { op: 'int', title: 'int rounds down', says: 'int: down to the whole number below.',
    hook: ['−3.7?', 'int says −4.'], bits: ['int', '−4', 'floor'],
    inputs: [['Value', [3.7, -3.7, 5.2, -0.5]]], result: 'Whole below',
    catch: ['Negatives go further down:', 'int(−3.7) is −4.'],
    learned: ['int rounds down', 'Negatives move away from 0', 'Excel: INT(A)'] },
  { op: 'trunc', title: 'trunc cuts the decimals', says: 'trunc: just drop the decimals.',
    hook: ['−3.7?', 'trunc says −3.'], bits: ['trunc', '−3', '✂'],
    inputs: [['Value', [3.7, -3.7, 5.2, -0.5]]], result: 'Whole part',
    catch: ['Unlike int,', 'negatives move toward 0.'],
    learned: ['trunc cuts the decimals', 'Same as int above zero', 'Excel: TRUNC(A)'] },
  { op: 'choose', title: 'choose picks by number', says: 'choose: the index picks a choice.', ports: true,
    hook: ['Case 1 or case 2?', 'One switch.'], bits: ['choose', '1', '2', 'case'],
    inputs: [['Case', [1, 2, 2, 1]], ['Base case', 100, 'units'], ['High case', 120, 'units']], result: 'Volume',
    catch: ['An index with no choice', 'is an error, as in Excel.'],
    learned: ['choose: an index, then choices', 'Each arrow adds a choice', 'Excel: CHOOSE(A, B, C)'] },
];

// ---------- each operator's model ----------

// The operators lesson 2.5 teaches (timing, conditions and rounding); the rest are 2.4's.
const LESSON_25 = ['period', 'if', 'choose', '=', '≠', 'and', 'or', 'not', 'round', 'roundup', 'rounddown'];

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fmtNum = (v) => typeof v !== 'number' ? 'error' : Number(v.toFixed(4)).toLocaleString('en-US', { maximumFractionDigits: 2 });

// The model as the episode opens it (inputs and the result) and as it ends (with the operator
// and its arrows), and where the operator goes.
function modelOf(spec){
  const nodes = [], edges = [], wire = [];
  let opAt, resultAt;
  const rect = (id, name, v, uom, x, y, w = W) => {
    const values = Array.isArray(v) ? v : null;
    const first = values ? values[0] : v;
    nodes.push(Object.assign({ id, type: 'value', x, y, w, h: H, text: name + (first == null ? '' : '\n' + first + (uom ? '\n' + uom : '')) },
      values ? { periodValues: values } : {}));
  };
  if(spec.layout === 'iferror'){
    // Revenue ÷ Units is an error while no unit is sold; iferror falls back on 0.
    rect('in0', 'Revenue', [0, 600, 1300, 1500], '$', 10, 10, 130);
    rect('in1', 'Units', [0, 50, 100, 120], 'units', 10, 110, 130);
    nodes.push({ id: 'div', type: 'operator', x: 175, y: 70, text: '÷' });
    rect('raw', 'Per unit', null, '', 230, 20, 130);
    rect('fb', 'Fallback', 0, '$', 230, 150, 130);
    edges.push({ id: 'd1', from: 'in0', to: 'div' }, { id: 'd2', from: 'in1', to: 'div' }, { id: 'd3', from: 'div', to: 'raw' });
    opAt = { x: 400, y: 90 };
    rect('res', spec.result, null, '', 470, 75, 140);
    resultAt = 'res';
    wire.push('raw', 'fb');
  } else {
    const n = spec.inputs.length;
    const ys = n === 0 ? [] : n === 1 ? [100] : n === 2 ? [55, 155] : [10, 100, 190];
    spec.inputs.forEach(([name, v, uom], i) => { rect('in' + i, name, v, uom, 30, ys[i]); wire.push('in' + i); });
    const mid = n ? (ys[0] + ys[n - 1]) / 2 + H / 2 : 132;
    opAt = { x: n ? 270 : 170, y: Math.round(mid - 22) };
    rect('res', spec.result, null, '', 400, Math.round(mid - H / 2));
    resultAt = 'res';
  }
  const start = nodes.map(x => Object.assign({}, x));
  const startEdges = edges.map(x => Object.assign({}, x));
  // The model once the episode has wired it: the operator, an arrow from each input in order
  // (to the named inputs in order, for if, round… and choose), and one to the result.
  nodes.push({ id: 'op', type: 'operator', x: opAt.x, y: opAt.y, text: spec.op });
  wire.forEach((id, i) => edges.push(Object.assign({ id: 'w' + i, from: id, to: 'op' }, spec.ports ? { toPort: i } : {})));
  edges.push({ id: 'wr', from: 'op', to: resultAt });
  return { start, startEdges, nodes, edges, wire, opAt, resultAt };
}

// The result in every year, worked out by fmIDE's own calculation.
function resultsOf(spec){
  const m = modelOf(spec);
  const system = { kind: 'system', version: 9, periods: PERIODS, canvases: [{ id: 'c1', name: 'Model', nodes: m.nodes, edges: m.edges }] };
  const out = IR.evaluateModel(IR.compileModel(system));
  return PERIODS.map((p, i) => { const v = out[0].values[i][m.resultAt]; return typeof v === 'number' ? v : null; });
}

function operatorEpisode(spec, index){
  const m = modelOf(spec);
  const r = resultsOf(spec);
  const names = m.wire.map(id => String(m.start.find(n => n.id === id).text).split('\n')[0]);
  return {
    id: 'B' + String(index + 2).padStart(2, '0'), title: spec.title, lessons: [LESSON_25.includes(spec.op) ? '2.5' : '2.4'],
    operator: spec.op, zoom: ZOOM, results: r,
    hook: { lines: spec.hook, bits: spec.bits },
    document: { name: slug(spec.result) + '.fmide', periods: PERIODS, canvas: 'Model', nodes: m.start, edges: m.startEdges },
    setup: async (h) => { await h.fm(() => fm.evaluate()); },
    scenes: [
      { id: 'insert', seconds: 8, captions: [{ at: 0, text: spec.says }],
        act: async (h) => { await h.insertOp(spec.op); await h.place({ op: spec.op }, m.opAt.x, m.opAt.y); await h.wait(500); } },
      { id: 'wire', seconds: 11, captions: [{ at: 0, text: m.wire.length ? 'Draw the arrows, then F9.' : 'One arrow out, then F9.' }],
        act: async (h, say) => {
          for(const name of names) await h.arrow(name, { op: spec.op });
          await h.arrow({ op: spec.op }, spec.result);
          await h.page.keyboard.press('Escape');
          await h.keys('F9');
          await say(spec.result + ' = ' + fmtNum(r[0]) + ' in 2027.');
          await h.spot(await h.node(spec.result));
          await h.wait(1200);
        } },
      { id: 'years', seconds: 10, captions: [{ at: 0, text: '2027 to 2030: ' + r.map(fmtNum).join(', ') + '.' }],
        act: async (h) => { for(let i = 1; i < PERIODS.length; i++){ await h.command('nextPeriod'); await h.wait(1300); } } },
      { id: 'catch', seconds: 5, card: { kind: 'statement', lines: spec.catch, bits: [] } },
      { id: 'to-excel', seconds: 4, captions: [{ at: 0, text: 'One click to ExcelExporter…' }],
        act: async (h) => { await h.openWindow('openExcelExporter', 'excel'); } },
      { id: 'generate', on: 'excel', seconds: 4, captions: [{ at: 0, text: '…and Generate.' }],
        act: async (h) => { await h.generate(spec.result); } },
      { id: 'sheet', seconds: 5, card: { kind: 'sheet', title: 'In Excel: a real formula.', cell: spec.result } },
    ],
    learned: spec.learned,
  };
}

// ---------- B01, the overview ----------

const OVERVIEW = {
  id: 'B01', title: '31 operators, one toolbox', lessons: ['2.4'], zoom: ZOOM,
  hook: { lines: ['+ − × ÷ … if, round, choose.', 'Every one, next.'], bits: ['+', '−', '×', '÷', '^', '%', '≤', 'if', 'max', 'round', 'choose', 'ln'] },
  document: { name: 'Profit.fmide', periods: PERIODS, canvas: 'Model',
    nodes: [
      { id: 'r', type: 'value', x: 30, y: 30, w: W, h: H, text: 'Revenue\n5000\n$', periodValues: [5000, 5500, 6000, 6500] },
      { id: 'c', type: 'value', x: 30, y: 150, w: W, h: H, text: 'Costs\n4600\n$', periodValues: [4600, 4700, 4800, 4900] },
      { id: 'o', type: 'operator', x: 270, y: 110, text: '−' },
      { id: 'p', type: 'value', x: 400, y: 98, w: W, h: H, text: 'Profit' },
    ],
    edges: [{ id: 'e1', from: 'r', to: 'o' }, { id: 'e2', from: 'c', to: 'o' }, { id: 'e3', from: 'o', to: 'p' }] },
  setup: async (h) => { await h.fm(() => fm.evaluate()); },
  scenes: [
    { id: 'tab', seconds: 12, captions: [{ at: 0, text: 'Insert tab: arithmetic, comparisons, functions.' }],
      act: async (h) => {
        await h.click(h.page.locator('.rb-tab', { hasText: /^Insert$/ }), h.page, { spot: false });
        for(const sym of ['+', '≤', 'max', 'if', 'ln']){
          const id = await h.fm((s) => fm.commands().find(c => /^insertOp\d+$/.test(c.id) && (c.label === 'Insert Operator ' + s || c.label.startsWith('Insert Operator ' + s + ' ('))).id, sym);
          const b = h.page.locator(`#ribbon [data-tip-cmd="${id}"]:visible`).first();
          await h.glide(b); await h.spot(b); await h.wait(900);
        }
      } },
    { id: 'picker', seconds: 9, captions: [{ at: 0, text: 'Or Add Operator: every one in a single list.' }],
      act: async (h) => {
        await h.command('addOperator');
        await h.page.locator('.op-picker').waitFor();
        await h.wait(2800);
        await h.keys('Escape');
      } },
    { id: 'order', seconds: 10, captions: [{ at: 0, text: 'Badges 1, 2: which input comes first.' }],
      act: async (h) => {
        await h.click(h.page.locator('.rb-tab', { hasText: /^Home$/ }), h.page, { spot: false });
        await h.spot(await h.node({ op: '−' }));
        await h.glide(await h.node({ op: '−' }));
        await h.keys('F9');
        await h.spot(await h.node('Profit'));
        await h.wait(1500);
      } },
    { id: 'kinds', seconds: 6, card: { kind: 'points', title: 'Four kinds', lines: ['Arithmetic: + − × ÷ ^ %', 'Compare: < > ≤ ≥ = ≠, and, or, not', 'Functions: min, max, if, round…', 'One input: abs, ln, exp, sqrt…'] } },
    { id: 'empty', seconds: 5, card: { kind: 'statement', lines: ['Nothing wired in?', 'It gives 0, as Excel does.'], bits: [] } },
    { id: 'same', seconds: 5, card: { kind: 'statement', lines: ['Every operator,', 'the same number in Excel.'], bits: ['=', '✓'] } },
  ],
  learned: ['The Insert tab holds them all', 'Add Operator lists every one', 'Badges show the order', 'Excel gives the same numbers'],
};

const EPISODES = [OVERVIEW].concat(OPERATORS.map(operatorEpisode));

module.exports = { EPISODES, OPERATORS, PERIODS, modelOf, resultsOf, fmtNum };
