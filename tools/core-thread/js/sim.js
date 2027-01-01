/**
 * OS がスレッドを論理プロセッサに割り当てる動きの模型。時間は整数の目盛りで進む。
 *
 * スレッドの処理は steps で表す。
 *   run  … 計算。work は速さ1の論理プロセッサで実行したときの目盛りの数
 *   lock … ロックを持ったまま行う計算。同時に1つのスレッドしか実行できない
 *   wait … 通信などの完了待ち。論理プロセッサを使わない
 */

/**
 * @param {{
 *   cpus: { kind?: string, speed?: number }[],
 *   threads: { id: string, prefers?: string, steps: { kind: 'run' | 'lock' | 'wait', work: number }[] }[],
 *   slice?: number, switchCost?: number,
 * }} options slice は、待っているスレッドがあるときに交代するまでの目盛りの数
 */
export function simulate({ cpus, threads, slice = Infinity, switchCost = 0 }) {
  const tasks = threads.map((thread) => ({ ...thread, index: -1, left: 0, state: 'ready' }));
  const seats = cpus.map((cpu) => ({ kind: cpu.kind, speed: cpu.speed ?? 1, task: null, last: null, used: 0, switching: 0 }));
  const ready = [];
  const lockQueue = [];
  const history = [];
  let holder = null;
  let switches = 0;

  /** 次の処理へ進める。続けて論理プロセッサを使えるなら true を返す。 */
  const advance = (task) => {
    task.index += 1;
    const step = task.steps[task.index];
    if (!step) {
      task.state = 'done';
      return false;
    }
    task.left = step.work;
    if (step.kind === 'wait') {
      task.state = 'wait';
      return false;
    }
    if (step.kind === 'lock') {
      if (holder && holder !== task) {
        task.state = 'blocked';
        lockQueue.push(task);
        return false;
      }
      holder = task;
    }
    return true;
  };
  const queue = (task) => {
    task.state = 'ready';
    ready.push(task);
  };
  const release = () => {
    holder = lockQueue.shift() ?? null;
    if (holder) queue(holder);
  };

  for (const task of tasks) if (advance(task)) queue(task);

  while (tasks.some((task) => task.state !== 'done')) {
    if (history.length > 1000) throw new Error('模型の計算が終わらない');

    while (ready.length > 0) {
      const free = seats.filter((seat) => !seat.task);
      if (free.length === 0) break;
      const task = ready.shift();
      const seat = free.find((entry) => task.prefers && entry.kind === task.prefers) ?? free.find((entry) => entry.last === task) ?? free[0];
      if (seat.last && seat.last !== task) {
        switches += 1;
        seat.switching = switchCost;
      }
      Object.assign(seat, { task, last: task, used: 0 });
      task.state = 'run';
    }

    const busy = seats.filter((seat) => seat.task);
    history.push({
      cpus: seats.map(({ task, switching }) => (task ? { thread: task.id, state: switching > 0 ? 'switch' : task.steps[task.index].kind } : null)),
      threads: tasks.map((task) => (task.state === 'run' ? task.steps[task.index].kind : task.state)),
    });

    for (const task of tasks) if (task.state === 'wait') task.left -= 1;
    for (const seat of busy) {
      if (seat.switching > 0) seat.switching -= 1;
      else {
        seat.task.left -= seat.speed;
        seat.used += 1;
      }
    }

    for (const task of tasks) if (task.state === 'wait' && task.left <= 0 && advance(task)) queue(task);
    for (const seat of busy) {
      const { task } = seat;
      if (task.left <= 0) {
        const finished = task.steps[task.index].kind;
        const next = task.steps[task.index + 1]?.kind;
        if (finished === 'lock' && next !== 'lock') release();
        if (!advance(task)) seat.task = null;
      }
      if (seat.task && seat.used >= slice && ready.length > 0) {
        seat.task = null;
        queue(task);
      }
    }
  }

  return {
    history,
    length: history.length,
    switches,
    /** 同じ目盛りに実行されていたスレッドの数の最大値。 */
    peak: Math.max(...history.map(({ cpus: row }) => row.filter((cell) => cell && cell.state !== 'switch').length)),
    /** スレッドごとの、終わった目盛り。 */
    ends: Object.fromEntries(tasks.map((task, i) => [task.id, history.findLastIndex(({ threads: row }) => row[i] !== 'done') + 1])),
  };
}

/** 目盛りごとの値を、同じ値が続く区間にまとめる。null の目盛りは区間にしない。 */
export function toSpans(cells) {
  const spans = [];
  cells.forEach((cell, at) => {
    if (!cell) return;
    const last = spans.at(-1);
    if (last && last.at + last.length === at && last.thread === cell.thread && last.state === cell.state) last.length += 1;
    else spans.push({ ...cell, at, length: 1 });
  });
  return spans;
}

/** 論理プロセッサごとの行。 */
export const byCpu = (result, labels) =>
  labels.map((label, i) => ({ label, spans: toSpans(result.history.map(({ cpus }) => cpus[i])) }));

/** スレッドごとの行。終わった後は区間にしない。 */
export const byThread = (result, threads, labels) =>
  threads.map(({ id }, i) => ({
    label: labels[i],
    spans: toSpans(result.history.map(({ threads: row }) => (row[i] === 'done' ? null : { thread: id, state: row[i] }))),
  }));

export const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
