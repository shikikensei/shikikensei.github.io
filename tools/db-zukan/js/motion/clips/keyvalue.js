import { SHELVES, stockEntries } from '../model.js';
import { getByKey, scanValues } from '../../operations.js';
import { group, label, tile } from '../draw.js';
import { mix, ramp } from '../timeline.js';

const wanted = stockEntries.find(({ name }) => name === 'ランタン');
const pairs = stockEntries.map(({ key, value }) => [key, String(value)]);
const direct = getByKey(pairs, wanted.key).lookups;
const scan = scanValues(pairs, String(wanted.value));
const inOrder = [...stockEntries].sort((a, b) => a.shelf - b.shelf);
const MANY = 10000000;
const EACH = 0.62;
const slotAt = (shelf) => [14 + ((shelf - 1) % 3) * 112, 128 + Math.floor((shelf - 1) / 3) * 46];

export default {
  id: 'keyvalue',
  title: '名前から値を取り出す',
  term: 'キーバリュー型',
  steps: [
    { name: '名前から棚を決める', sec: 9, text: '「在庫:テント」のような名前（キー）から、決まった計算で棚の番号を求め、値を置きます。同じ名前なら、いつも同じ番号です。' },
    { name: '名前を指定して取り出す', sec: 7, text: `ランタンの在庫を調べます。もう一度同じ計算をすると、棚の番号が分かります。開ける棚は${direct}つです。` },
    { name: '値の内容から探す', sec: 9, text: `「在庫が${wanted.value}つの用品」を探すと、棚の番号を計算できません。値の入った${scan.lookups}の棚を、全部開けて確かめます。` },
    { name: '件数が増えたとき', sec: 7, text: '名前を指定した取り出しは、件数が増えても開ける棚の数がほとんど変わりません。値から探す量は、件数に比例します。' },
  ],
  notes: [
    '名前から番号を求める計算を、ハッシュ関数と呼びます。',
    '違う名前が同じ棚になることもあります。その場合は、棚の中で名前を比べます。図では、重ならない例を選びました。',
    '棚を複数の機械に分けて置けば、計算した番号で担当の機械が決まります。キーバリュー型が、機械を増やして分担させやすい理由です。',
  ],
  build(svg) {
    const main = group(svg);
    const ask = tile(main.element, { x: 14, y: 12, w: 332, h: 36, size: 16 });
    const machine = tile(main.element, { x: 90, y: 62, w: 180, h: 36, state: 'log', size: 15, r: 18 });
    const slots = Array.from({ length: SHELVES }, (_, i) => {
      const [x, y] = slotAt(i + 1);
      const frame = tile(main.element, { x, y, w: 108, h: 42 });
      label(main.element, { x: x + 6, y: y + 14, text: i + 1, size: 12, anchor: 'start', tone: 'muted' });
      return frame;
    });
    const items = stockEntries.map(({ name, value, shelf }) => {
      const [x, y] = slotAt(shelf);
      return {
        name: label(main.element, { x: x + 54, y: y + 35, text: name, size: 12.5 }),
        value: label(main.element, { x: x + 100, y: y + 16, text: value, size: 15, anchor: 'end' }),
      };
    });
    const mover = tile(main.element, { w: 108, h: 26, state: 'on', size: 12.5, r: 13 });
    const score = tile(main.element, { x: 14, y: 370, w: 332, h: 38, size: 16 });

    const board = group(svg);
    const columns = [70, 180, 290];
    ['用品の数', '名前を指定', '値から探す'].forEach((text, i) => label(board.element, { x: columns[i], y: 110, text, tone: 'muted' }));
    const rows = [[stockEntries.length, String(stockEntries.length)], [MANY, `${(MANY / 10000).toLocaleString('ja-JP')}万`]].map(([, text], i) => {
      const row = group(board.element).at(0, 130 + i * 100);
      tile(row.element, { x: 14, w: 112, h: 76, text: `${text}件`, state: 'bare', size: 17 });
      tile(row.element, { x: 130, w: 100, h: 76, text: direct, state: 'log', size: 26 });
      tile(row.element, { x: 240, w: 106, h: 76, text, state: 'read', size: 20 });
      return row;
    });
    label(board.element, { x: 180, y: 352, text: '数字は、開ける棚の数', size: 13, tone: 'muted' });

    return (at) => {
      const [put, get, search, grow] = [0, 1, 2, 3].map(at);
      main.alpha(1 - ramp(grow, 0, 0.4));
      board.alpha(ramp(grow, 0.3, 0.7));
      rows.forEach((row, i) => row.alpha(ramp(grow, 0.6 + i * 1.2, 1.1 + i * 1.2)));

      const index = Math.floor((put - 1.2) / EACH);
      const putting = get < 0 && index >= 0 && index < stockEntries.length;
      const local = put - 1.2 - index * EACH;
      items.forEach(({ name, value }, i) => {
        const alpha = put >= 1.2 + i * EACH + 0.55 ? 1 : 0;
        name.alpha(alpha);
        value.alpha(alpha);
      });

      const opened = Math.max(0, Math.min(inOrder.length, Math.floor((search - 1) / 0.6) + 1));
      const found = get > 3.2 && search < 0;
      slots.forEach((slot, i) => {
        const shelf = i + 1;
        const order = inOrder.findIndex((entry) => entry.shelf === shelf);
        if (search >= 0) {
          const seen = order >= 0 && order < opened;
          slot.state(!seen ? 'plain' : inOrder[order].value === wanted.value ? 'good' : 'read');
        } else slot.state(found && shelf === wanted.shelf ? 'good' : 'plain');
      });

      const entry = putting ? stockEntries[index] : get >= 0 && search < 0 ? wanted : null;
      const known = putting ? local > 0.15 : get > 1.4;
      ask.text(search >= 0 ? `在庫が${wanted.value}つの用品は？` : get >= 0 ? `${wanted.key} は？` : entry ? `${entry.key} = ${entry.value}` : '名前 = 値').state(get >= 0 ? 'on' : 'bare');
      machine.text(search >= 0 ? '計算できない' : entry && known ? `計算 → ${entry.shelf}番の棚` : '名前から計算').state(search >= 0 ? 'ghost' : 'log');

      const p = putting ? ramp(local, 0.15, 0.55) : ramp(get, 1.8, 3);
      const moving = putting ? local < 0.55 : get > 1.4 && get < 3.2 && search < 0;
      mover.alpha(entry && moving ? 1 : 0);
      if (entry) {
        const [x, y] = slotAt(entry.shelf);
        mover.text(entry.name).at(mix(126, x, p), mix(67, y + 8, p));
      }

      const lookups = search >= 0 ? opened : found ? direct : 0;
      score.alpha(get >= 0 ? 1 : 0).text(`開けた棚　${lookups}つ`);
      score.state(found ? 'good' : search >= 0 && opened === inOrder.length ? 'read' : 'bare');
    };
  },
};
