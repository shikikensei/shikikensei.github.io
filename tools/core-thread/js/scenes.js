/** 各ページの図で計算する場面。 */
import { NAMES, simulate } from './sim.js';

const run = (work) => ({ kind: 'run', work });
const lock = (work) => ({ kind: 'lock', work });
const wait = (work) => ({ kind: 'wait', work });
const many = (count, make) => NAMES.slice(0, count).map((id) => ({ id, steps: make(id) }));

/** 並行と並列。同じ量の計算をするスレッドを、論理プロセッサに割り当てる。 */
export function sharing({ cpus, threads, slice }) {
  const list = many(threads, () => [run(6)]);
  const result = simulate({ cpus: Array.from({ length: cpus }, () => ({})), threads: list, slice, switchCost: 1 });
  /* 2つ以上のスレッドが、始まっていて終わっていない目盛りがあれば並行とする。 */
  const starts = list.map(({ id }) => result.history.findIndex(({ cpus: row }) => row.some((cell) => cell?.thread === id)));
  const concurrent = result.history.some((_, t) => list.filter(({ id }, i) => starts[i] <= t && t < result.ends[id]).length > 1);
  return { ...result, concurrent, parallel: result.peak > 1 };
}

/** P コアと E コア。模型では E コアの速さを P コアの半分とする。A が重い処理。 */
export const HYBRID_CPUS = [
  ...Array.from({ length: 2 }, () => ({ kind: 'P', speed: 1 })),
  ...Array.from({ length: 4 }, () => ({ kind: 'E', speed: 0.5 })),
];
export function hybrid(heavyOn) {
  const light = heavyOn === 'P' ? 'E' : 'P';
  const threads = many(6, (id) => [run(id === 'A' ? 16 : 4)]).map((thread) => ({ ...thread, prefers: thread.id === 'A' ? heavyOn : light }));
  return simulate({ cpus: HYBRID_CPUS, threads });
}

/** ロックの競合。4つのスレッドが、8目盛りの処理のうち一部をロックの中で行う。 */
export const LOCK_THREADS = 4;
export function contention(locked) {
  const round = [run(4 - locked), lock(locked)].filter(({ work }) => work > 0);
  const threads = many(LOCK_THREADS, () => [...round, ...round]);
  const result = simulate({ cpus: Array.from({ length: LOCK_THREADS }, () => ({})), threads });
  const alone = LOCK_THREADS * 8;
  return { ...result, list: threads, alone, speedup: alone / result.length };
}

/** Python の4つの仕事を、方法を変えて進める。論理プロセッサは4個ある。 */
export const JOBS = {
  compute: { name: '計算', steps: [run(6)] },
  network: { name: '通信待ち', steps: [run(1), wait(6), run(1)] },
};
export const METHODS = [
  { id: 'serial', name: '1つずつ順に実行', short: '順に実行', cpus: 1 },
  { id: 'threads', name: 'スレッド（GILあり）', short: 'スレッド', cpus: 1, slice: 2 },
  { id: 'asyncio', name: '非同期処理（asyncio）', short: '非同期処理', cpus: 1 },
  { id: 'processes', name: 'プロセス', short: 'プロセス', cpus: 4 },
  { id: 'free', name: 'スレッド（GILなし）', short: 'スレッド', cpus: 4 },
];
export function python(jobId, methodId) {
  const { steps } = JOBS[jobId];
  const method = METHODS.find(({ id }) => id === methodId);
  const list = many(4, () => steps);
  if (methodId !== 'serial') {
    /* GIL のあるスレッドと asyncio は、論理プロセッサが何個あっても、Python の処理を同時に1つしか進めない。 */
    return { ...simulate({ cpus: Array.from({ length: method.cpus }, () => ({})), threads: list, slice: method.slice }), list };
  }
  /* 前の仕事が終わるまで、次の仕事を始めない。 */
  const each = simulate({ cpus: [{}], threads: list.slice(0, 1) });
  const history = list.flatMap((_, turn) =>
    each.history.map(({ threads: [state] }) => ({ cpus: [], threads: list.map((_, i) => (i === turn ? state : i < turn ? 'done' : 'idle')) })),
  );
  return { history, length: history.length, peak: 1, switches: 0, list };
}
