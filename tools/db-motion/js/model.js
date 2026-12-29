/** 各動画に出る値の計算。画面の数字はここで求め、動画の中に直接書かない。 */

/* ---- 索引 ---- */
export const TABLE = { rows: 64, perPage: 4, fanout: 16, target: 42 };

/** 番号順でない並び。毎回同じ順になる。 */
export const storedKeys = (count) => Array.from({ length: count }, (_, i) => ((i * 37 + 11) % count) + 1);

export const chunk = (items, size) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** 端から読むときのページ数。 */
export const scanPages = (rows, perPage) => Math.ceil(rows / perPage);

/** 索引の段数。1ページに fanout 個の見出しが入り、最上段が1ページになるまで重ねる。 */
export function indexLevels(rows, fanout) {
  let pages = Math.ceil(rows / fanout);
  let levels = 1;
  while (pages > 1) {
    pages = Math.ceil(pages / fanout);
    levels += 1;
  }
  return levels;
}

/** 索引で1件を探すときのページ数。索引の各段で1ページ、記録で1ページを読む。 */
export const lookupPages = (rows, fanout) => indexLevels(rows, fanout) + 1;

/* ---- 結合 ---- */
export const products = [
  { id: 11, name: '豆' },
  { id: 14, name: '紅茶' },
  { id: 17, name: 'ケーキ' },
  { id: 20, name: 'パン' },
  { id: 22, name: 'スープ' },
];
export const orders = [17, 11, 22, 14, 11, 20].map((product, i) => ({ id: i + 1, product }));
export const BOXES = 4;
export const boxOf = (id) => id % BOXES;

/** 商品を箱に分ける。 */
export const buildBoxes = (items) =>
  Array.from({ length: BOXES }, (_, box) => items.filter((item) => boxOf(item.id) === box));

/** 注文ごとに、箱の中で比べた商品と、一致した商品を返す。 */
export function probe(orderList, boxes) {
  return orderList.map((order) => {
    const compared = boxes[boxOf(order.product)];
    return { order, compared, match: compared.find((item) => item.id === order.product) };
  });
}

/* ---- トランザクション ---- */
export const accounts = { a: 10000, b: 3000 };
export const AMOUNT = 4000;
const writes = [{ key: 'a', change: -AMOUNT }, { key: 'b', change: AMOUNT }];

/** 書き込みを done 個だけ終えた時点の残高。取り消すと最初の残高に戻る。 */
export function transfer(done, { rollback = false } = {}) {
  const result = { ...accounts };
  if (!rollback) for (const { key, change } of writes.slice(0, done)) result[key] += change;
  return result;
}
export const total = ({ a, b }) => a + b;

/* ---- 同時の書き込み ---- */
export const STOCK = 10;

/** 手順（'1:read' のような文字列）を順に実行し、手順ごとの在庫と、各レジの手元の値を返す。 */
export function runRegisters(sequence, stock = STOCK) {
  const hand = {};
  return sequence.map((action) => {
    const [register, kind] = action.split(':');
    if (kind === 'read') hand[register] = stock;
    else if (kind === 'subtract') hand[register] -= 1;
    else stock = hand[register];
    return { action, stock, hand: { ...hand } };
  });
}
export const OVERLAPPED = ['1:read', '2:read', '1:subtract', '2:subtract', '1:write', '2:write'];
export const LOCKED = ['1:read', '1:subtract', '1:write', '2:read', '2:subtract', '2:write'];

/* ---- デッドロック ---- */
/**
 * 待ち合わせの循環を探す。
 * @param {Record<string, string>} holders 記録ごとの、ロックしている処理
 * @param {Record<string, string>} waits 処理ごとの、待っている記録
 * @returns {string[]} 循環に含まれる処理。なければ空
 */
export function findCycle(holders, waits) {
  for (const start of Object.keys(waits)) {
    const seen = [];
    let current = start;
    while (current && !seen.includes(current)) {
      seen.push(current);
      current = holders[waits[current]];
    }
    if (current === start) return seen;
  }
  return [];
}

/* ---- 障害からの回復 ---- */
export const initialStock = { 豆: 20, 牛乳: 8, 卵: 30, 紅茶: 12 };
export const log = [
  { id: 1, key: '豆', value: 18, committed: true },
  { id: 2, key: '卵', value: 24, committed: true },
  { id: 3, key: '豆', value: 15, committed: true },
  { id: 4, key: '紅茶', value: 11, committed: true },
  { id: 5, key: '牛乳', value: 5, committed: false },
];

/** ログの先頭から count 件を適用した値。recovery では、確定していない変更を除く。 */
export function applyLog(stock, entries, count, { recovery = false } = {}) {
  const result = { ...stock };
  for (const { key, value, committed } of entries.slice(0, count)) {
    if (committed || !recovery) result[key] = value;
  }
  return result;
}
