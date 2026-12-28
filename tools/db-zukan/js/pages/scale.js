/** 「3 数える、意味で探す」のページ。 */
import { gear, rentals, searches } from '../data.js';
import { RENTAL_COLUMNS } from '../shapes.js';
import { matchWords, nearest, touched } from '../operations.js';
import { itemLayout, MAP, queryLayout } from '../map.js';
import { format, h, one, options, out, s, shortDate, view } from '../dom.js';

export function setupScalePage() {
  setupStores();
  setupMap();
}

/** 図に示す、追加する1件と取り出す1件。 */
const ADDED = { id: 9, date: '2026-12-05', memberId: 3, gearId: 6, nights: 1, fee: 800 };
const TARGET_ID = 4;

/** 狭い枠に収めるため、列の名前は「番号」の前で折り返せるようにする。 */
const short = (key, value) => (key === 'date' ? shortDate(value) : format(value));
const heading = (label) => h('span', { class: 'cell name', text: label.replace(/(.)番号$/, '$1\u200b番号') });

function setupStores() {
  const operation = one('#operation');
  const size = one('#size');
  const rowStore = view('rowStore');
  const columnStore = view('columnStore');

  const render = () => {
    const op = operation.value;
    const shown = op === 'add' ? [...rentals, ADDED] : rentals;
    const isNeeded = (row, key) =>
      (op === 'sum' && key === 'fee') || (op === 'get' && row.id === TARGET_ID) || (op === 'add' && row.id === ADDED.id);
    const cell = (row, key, layout) => {
      // 行ごとの持ち方で合計を出すときは、使わない値も同じ組に入っているため一緒に読む。
      const state = isNeeded(row, key) ? 'cell hit' : layout === 'row' && op === 'sum' ? 'cell read' : 'cell';
      return h('span', { class: state, text: short(key, row[key]) });
    };

    rowStore.replaceChildren(
      h('div', { class: 'heads' }, RENTAL_COLUMNS.map(({ label }) => heading(label))),
      ...shown.map((row) => h('div', { class: 'group' }, RENTAL_COLUMNS.map(({ key }) => cell(row, key, 'row')))),
    );
    columnStore.style.setProperty('--rows', shown.length);
    columnStore.replaceChildren(
      ...RENTAL_COLUMNS.map(({ key, label }) => h('div', { class: 'group' }, heading(label), shown.map((row) => cell(row, key, 'column')))),
    );

    const rows = Number(size.value);
    const verb = op === 'add' ? '書く' : '読む';
    for (const layout of ['row', 'column']) {
      const { values, needed, groups } = touched({ layout, operation: op, rows, columns: RENTAL_COLUMNS.length });
      const use = values === needed ? '' : `そのうち合計に使う値は${count(needed)}個です。`;
      out(`${layout}Result`).textContent = `${verb}値は${count(values)}個、${verb}場所は${count(groups)}組です。${use}`;
    }
  };
  operation.addEventListener('change', render);
  size.addEventListener('change', render);
  render();
}

/** 大きな数を「6億」のように書く。 */
function count(value) {
  if (value >= 1e8) return `${format(value / 1e8)}億`;
  if (value >= 1e4) return `${format(value / 1e4)}万`;
  return format(value);
}

function setupMap() {
  const svg = one('#map');
  const select = one('#search');
  options(select, searches.map(({ id, text }) => [id, `「${text}」`]));

  const links = s('g');
  const points = gear.map((item) => {
    const { x, y, label } = itemLayout(item);
    const node = s('g', {}, s('circle', { cx: x, cy: y, r: MAP.point }), s('text', { x: label.x, y: label.y, 'text-anchor': 'middle', text: item.name }));
    return { item, x, y, node };
  });
  const mark = s('path');
  const name = s('text', { 'text-anchor': 'middle', text: '質問' });
  svg.append(links, ...points.map((point) => point.node), s('g', { class: 'query' }, mark, name));

  const render = () => {
    const search = searches.find(({ id }) => id === select.value);
    const hits = nearest(gear, search.pos, 3);
    const { x, y, label } = queryLayout(search.pos, gear);
    const r = MAP.mark;
    mark.setAttribute('d', `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`);
    name.setAttribute('x', label.x);
    name.setAttribute('y', label.y);
    links.replaceChildren(
      ...points.filter(({ item }) => hits.some((hit) => hit.item === item)).map((point) => s('line', { x1: x, y1: y, x2: point.x, y2: point.y, class: 'link used' })),
    );
    for (const { item, node } of points) {
      node.setAttribute('class', hits.some((hit) => hit.item === item) ? 'point reached' : 'point');
    }
    out('nearResult').replaceChildren(
      ...hits.map(({ item, distance }) =>
        h('li', {}, h('strong', { text: item.name }), `（${item.note}）`, h('span', { class: 'distance', text: `距離 ${distance.toFixed(2)}` })),
      ),
    );
    const matched = matchWords(gear, search.text);
    out('wordResult').textContent =
      matched.length > 0
        ? `${matched.map((item) => item.name).join('、')}が見つかりました。品名か説明に「${search.text}」という文字の並びがあるためです。`
        : `0件です。品名にも説明にも「${search.text}」という文字の並びがないためです。`;
  };
  select.addEventListener('change', render);
  render();
}
