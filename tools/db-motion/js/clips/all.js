/** 動画の一覧。並び順は見る順番。 */
import search from './search.js';
import join from './join.js';
import transaction from './transaction.js';
import lock from './lock.js';
import deadlock from './deadlock.js';
import recovery from './recovery.js';

export const clips = [search, join, transaction, lock, deadlock, recovery];
