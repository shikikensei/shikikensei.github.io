/**
 * 動画に出る値の計算。画面の数字はここで求め、動画の中に直接書かない。
 * 記録は js/data.js の1組を使い、図鑑のほかのページと同じ計算ができるものは shapes.js と operations.js を使う。
 */
import { gear, members, rentals } from '../data.js';

const named = (name) => gear.find((item) => item.name === name);

/* ---- 索引 ---- */
/** 会員が64人に増えたときの会員の表。番号だけを使う。 */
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
/** 図に収めるため、1〜6番の用品と、その用品の貸出だけを使う。 */
export const joinGear = gear.filter(({ id }) => id <= 6);
export const joinRentals = rentals.filter(({ gearId }) => gearId <= 6);
export const BOXES = 4;
export const boxOf = (id) => id % BOXES;

/** 用品を箱に分ける。 */
export const buildBoxes = (items) =>
  Array.from({ length: BOXES }, (_, box) => items.filter((item) => boxOf(item.id) === box));

/** 貸出ごとに、箱の中で比べた用品と、一致した用品を返す。 */
export function probe(rentalList, boxes) {
  return rentalList.map((rental) => {
    const compared = boxes[boxOf(rental.gearId)];
    return { rental, compared, match: compared.find((item) => item.id === rental.gearId) };
  });
}

/* ---- トランザクション ---- */
/** テントを1つ貸す前の記録。表のページの操作と同じ値から始める。 */
export const tent = { stock: named('テント').stock, lent: 0 };

/** 書き込みを done 個だけ終えた時点の記録。1つ目は在庫を減らし、2つ目は貸出を書く。取り消すと元に戻る。 */
export const lend = (done, { rollback = false } = {}) =>
  rollback ? { ...tent } : { stock: tent.stock - (done >= 1 ? 1 : 0), lent: tent.lent + (done >= 2 ? 1 : 0) };
export const total = ({ stock, lent }) => stock + lent;

/* ---- 同時の書き込み ---- */
export const LANTERNS = named('ランタン').stock;

/** 手順（'1:read' のような文字列）を順に実行し、手順ごとの在庫と、各窓口の手元の値を返す。 */
export function runCounters(sequence, stock = LANTERNS) {
  const hand = {};
  return sequence.map((action) => {
    const [counter, kind] = action.split(':');
    if (kind === 'read') hand[counter] = stock;
    else if (kind === 'subtract') hand[counter] -= 1;
    else stock = hand[counter];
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
export const initialStock = Object.fromEntries(['テント', 'タープ', '寝袋', 'ランタン'].map((name) => [name, named(name).stock]));

/** 変更履歴。どれも1つ貸し出した記録で、最後の1件だけが未確定。 */
export const log = ['ランタン', '寝袋', 'ランタン', 'テント', 'タープ'].map((key, i, keys) => {
  const before = initialStock[key] - keys.slice(0, i).filter((other) => other === key).length;
  return { id: i + 1, key, before, value: before - 1, committed: i < keys.length - 1 };
});

/** 変更履歴の先頭から count 件を適用した値。recovery では、確定していない変更を除く。 */
export function applyLog(stock, entries, count, { recovery = false } = {}) {
  const result = { ...stock };
  for (const { key, value, committed } of entries.slice(0, count)) {
    if (committed || !recovery) result[key] = value;
  }
  return result;
}

/* ---- キーバリュー型 ---- */
export const SHELVES = 15;
const HASH_MULTIPLIER = 62;

/** 名前から棚の番号を計算する。同じ名前からは、いつも同じ番号になる。倍率は、図の10件が別々の棚に入る値を選んだ。 */
export const shelfOf = (name) =>
  ([...name].reduce((sum, char) => (sum * HASH_MULTIPLIER + char.codePointAt(0)) % 9973, 0) % SHELVES) + 1;

export const stockEntries = gear.map(({ name, stock }) => ({ name, key: `在庫:${name}`, value: stock, shelf: shelfOf(`在庫:${name}`) }));

/* ---- グラフ型 ---- */
/** start から hops 段たどるときに、段ごとに調べる線の数。それぞれの会員が持つ線だけを見る。 */
export function edgesPerHop(edges, distance, hops) {
  return Array.from({ length: hops }, (_, hop) => {
    const frontier = [...distance].filter(([, value]) => value === hop).map(([id]) => id);
    return frontier.reduce((sum, id) => sum + edges.filter((edge) => edge.includes(id)).length, 0);
  });
}

export const memberName = (id) => members.find((member) => member.id === id).name;
