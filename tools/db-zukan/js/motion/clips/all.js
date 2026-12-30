/** 動画の一覧。図鑑のページの順に並べ、見出しごとにまとめる。 */
import columnar from './columnar.js';
import deadlock from './deadlock.js';
import wholeDocument from './document.js';
import graph from './graph.js';
import join from './join.js';
import keyvalue from './keyvalue.js';
import lock from './lock.js';
import recovery from './recovery.js';
import search from './search.js';
import transaction from './transaction.js';
import vector from './vector.js';

export const GROUPS = [
  { name: '1 表で持つ', clips: [join, search, transaction, lock, deadlock, recovery] },
  { name: '2 表に収まらない記録', clips: [wholeDocument, keyvalue, graph] },
  { name: '3 集計と意味の検索', clips: [columnar, vector] },
];
export const clips = GROUPS.flatMap((group) => group.clips);
