import { rentals } from '../../data.js';
import { touched } from '../../operations.js';
import { RENTAL_COLUMNS, toColumns } from '../../shapes.js';
import { group, label, tile } from '../draw.js';
import { linear, mix, ramp } from '../timeline.js';

const NAMES = ['番号', '日付', '会員', '用品', '泊数', '料金'];
const columns = toColumns(rentals);
const FEE = columns.findIndex(({ key }) => key === 'fee');
const width = RENTAL_COLUMNS.length;
const measure = (layout, operation, rows) => touched({ layout, operation, rows, columns: width });
const HUNDRED_MILLION = 100000000;
const byRow = measure('row', 'sum', rentals.length).values;
const byColumn = measure('column', 'sum', rentals.length).values;
const inHundredMillions = (layout) => measure(layout, 'sum', HUNDRED_MILLION).values / HUNDRED_MILLION;
const addRow = measure('row', 'add', rentals.length).groups;
const addColumn = measure('column', 'add', rentals.length).groups;
/** 図のページで追加する1件と同じ内容。 */
const ADDED = { id: 9, date: '2026-12-05', memberId: 3, gearId: 6, nights: 1, fee: 800 };
const show = (key, value) => (key === 'date' ? value.slice(5).replace('-', '/') : value.toLocaleString('ja-JP'));
const inRows = (row, column) => [38 + column * 52, 40 + row * 31];
const inColumns = (row, column) => [15 + row * 37, 27 + column * 45];
const START = 0.8;

export default {
  id: 'columnar',
  title: '必要な列だけを読む',
  term: '列指向型',
  steps: [
    { name: '行ごとの置き方', sec: 6, text: `貸出${rentals.length}件の表です。リレーショナル型は、貸出1件の${width}つの値を続けて置きます。図の枠1つが、まとめて置かれた1件です。` },
    { name: '料金を合計する', sec: 8, text: `必要なのは料金だけです。ほかの値も続けて置かれているため、一緒に読みます。読む値は${byRow}個です。` },
    { name: '列ごとの置き方', sec: 7, text: '列指向型は、同じ列の値を続けて置きます。番号は番号だけ、料金は料金だけが、横に並びます。' },
    { name: '料金の列だけを読む', sec: 6, text: `料金の並びだけを読めば、合計が出ます。読む値は${byColumn}個で、結果は同じです。` },
    { name: '1億件の合計', sec: 6, text: `貸出が1億件になると、読む値は${inHundredMillions('row')}億個と${inHundredMillions('column')}億個です。大量の集計に列指向型が使われるのは、この差のためです。` },
    { name: '1件を追加する', sec: 8, text: `1件の追加は苦手です。行ごとなら${addRow}か所に書けば済みますが、列ごとでは${addColumn}つの並びに1つずつ書きます。` },
  ],
  notes: [
    '日々の貸出はリレーショナル型に記録し、集計するときに列指向型へ写す、という組み合わせがよく使われます。',
    '同じ種類の値が並ぶと、小さく圧縮できます。実際の製品では、読む量がさらに減ります。',
    '実際の製品は、数千件以上をひとかたまりにして読み書きします。',
  ],
  build(svg) {
    const main = group(svg);
    const heads = NAMES.map((text) => group(main.element));
    heads.forEach((head, i) => label(head.element, { x: 0, y: 0, text: NAMES[i], size: 13, tone: 'muted' }));
    const rowFrames = rentals.map((_, r) => tile(main.element, { x: 34, y: 37 + r * 31, w: 306, h: 28, state: 'frame' }));
    const columnFrames = columns.map((_, c) => tile(main.element, { x: 12, y: 24 + c * 45, w: 336, h: 28, state: 'frame' }));
    const cells = columns.flatMap(({ key, values }, c) => values.map((value, r) => ({ r, c, value, tile: tile(main.element, { w: 36, h: 22, text: show(key, value), state: 'bare', size: 12 }) })));
    const extra = RENTAL_COLUMNS.map(({ key }) => tile(main.element, { w: 36, h: 22, text: show(key, ADDED[key]), state: 'on', size: 12 }));
    const sum = tile(main.element, { x: 14, y: 306, w: 332, h: 42, size: 18 });
    const left = tile(main.element, { x: 14, y: 362, w: 163, h: 42 });
    const right = tile(main.element, { x: 183, y: 362, w: 163, h: 42 });

    return (at) => {
      const [, sumRows, turn, sumColumn, huge, add] = [0, 1, 2, 3, 4, 5].map(at);
      /* 列を左から1つずつ動かす。 */
      const move = (c) => ramp(turn, 0.6 + c * 0.5, 1.5 + c * 0.5);
      const readRows = Math.floor(linear(sumRows, START, 7) * byRow);
      const readColumn = Math.floor(linear(sumColumn, START, 4) * byColumn);

      heads.forEach((head, i) => head.at(mix(38 + i * 52 + 18, 26, move(i)), mix(24, 20 + i * 45, move(i))));
      rowFrames.forEach((frame) => frame.alpha(1 - ramp(turn, 0.3, 0.9)));
      columnFrames.forEach((frame, c) => frame.alpha(ramp(turn, 1.2 + c * 0.5, 1.6 + c * 0.5)).state(sumColumn >= START && add < 0 && c === FEE ? 'pick' : 'frame'));
      cells.forEach(({ r, c, tile: cell }) => {
        const [x0, y0] = inRows(r, c);
        const [x1, y1] = inColumns(r, c);
        cell.at(mix(x0, x1, move(c)), mix(y0, y1, move(c)));
        cell.alpha(turn > 0.6 && move(c) === 0 ? 0.3 : 1);
        const order = r * width + c;
        const inSum = turn < 0 && sumRows >= 0 && order < readRows;
        const inFee = sumColumn >= 0 && add < 0 && c === FEE && r < readColumn;
        cell.state(inFee || (inSum && c === FEE) ? 'on' : inSum ? 'read' : 'bare');
      });
      extra.forEach((cell, c) => {
        const q = ramp(add, 0.8 + c * 0.8, 1.4 + c * 0.8);
        const [x1, y1] = inColumns(rentals.length, c);
        cell.alpha(add >= 0.3 ? 1 : 0).at(mix(44 + c * 48, x1, q), mix(312, y1, q));
      });

      const count = sumColumn >= 0 ? readColumn : Math.floor(readRows / width);
      const amount = rentals.slice(0, count).reduce((value, { fee }) => value + fee, 0);
      const summing = (sumRows >= 0 && turn < 0) || (sumColumn >= 0 && add < 0);
      sum.alpha(summing ? 1 : 0).text(`料金の合計　${amount.toLocaleString('ja-JP')}円`).state(count === rentals.length ? 'good' : 'bare');

      left.alpha(ramp(sumRows, 0, 0.4));
      right.alpha(ramp(sumColumn, 0, 0.4));
      if (add >= 0) {
        left.text(`行ごと ${addRow}か所に書く`).state('good');
        right.text(`列ごと ${Math.min(addColumn, Math.max(0, Math.floor((add - 1.4) / 0.8) + 1))}か所に書く`).state('read');
      } else if (huge >= 0) {
        left.text(`行ごと ${inHundredMillions('row')}億個`).state('read');
        right.text(`列ごと ${inHundredMillions('column')}億個`).state('good');
      } else {
        left.text(`行ごと ${sumRows < 0 ? 0 : readRows}個を読む`).state('plain');
        right.text(`列ごと ${sumColumn < 0 ? 0 : readColumn}個を読む`).state('plain');
      }
    };
  },
};
