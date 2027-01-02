/**
 * 1つのコアが1サイクルに複数の命令を実行する動きの模型。
 * 命令の流れは、同時に実行できる命令の数を並べた配列で表す。0 はメモリからの値を待つサイクル。
 */
export const WIDTH = 4;
export const LOADS = {
  waiting: { name: 'メモリ待ちがある処理', streams: [[4, 2, 0, 0, 4, 3, 0, 2, 4, 2], [3, 0, 2, 4, 0, 3, 4, 0, 0, 4]] },
  dense: { name: 'メモリ待ちがない処理', streams: [[4, 3, 4, 4, 3, 4, 4, 3, 4, 4], [3, 4, 4, 3, 4, 4, 4, 4, 3, 4]] },
};

/** 命令の流れを、1つのコアで同時に進める。返り値は、サイクルごとに実行欄へ入ったスレッドの番号。 */
export function issue(streams) {
  const heads = streams.map((groups) => ({ groups, at: 0, left: groups[0] ?? 0 }));
  const cycles = [];
  while (heads.some(({ groups, at }) => at < groups.length)) {
    const cells = [];
    /* 先に欄を使うスレッドを、サイクルごとに入れ替える。 */
    const order = heads.map((_, i) => (i + cycles.length) % heads.length);
    for (const i of order) {
      const head = heads[i];
      if (head.at >= head.groups.length) continue;
      const count = Math.min(head.left, WIDTH - cells.length);
      for (let n = 0; n < count; n += 1) cells.push(i);
      head.left -= count;
      if (head.left === 0) {
        head.at += 1;
        head.left = head.groups[head.at] ?? 0;
      }
    }
    cycles.push(cells);
  }
  return cycles;
}

/**
 * 2つのスレッドを終えるまでの動きを、3通りの構成で求める。
 * @param {'single' | 'smt' | 'dual'} mode
 */
export function runCore(loadId, mode) {
  const { streams } = LOADS[loadId];
  const alone = streams.map((stream, i) => issue([stream]).map((cells) => cells.map(() => i)));
  const cores = { single: () => [alone.flat()], smt: () => [issue(streams)], dual: () => alone }[mode]();
  const length = Math.max(...cores.map((core) => core.length));
  const used = streams.flat().reduce((sum, count) => sum + count, 0);
  return { cores, length, used, usage: used / (WIDTH * length * cores.length) };
}
