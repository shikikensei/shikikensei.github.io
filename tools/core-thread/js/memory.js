/** プロセスとスレッドのメモリの模型。スレッド A と B が、変数 x を読み書きする。 */

/** @param {boolean} together A と B が同じプロセスにあるか */
export const start = (together) => ({
  together,
  processes: together
    ? [{ name: 'プロセス1', threads: ['A', 'B'], x: 1, alive: true }]
    : [
        { name: 'プロセス1', threads: ['A'], x: 1, alive: true },
        { name: 'プロセス2', threads: ['B'], x: 1, alive: true },
      ],
});

const update = (state, change) => ({ ...state, processes: state.processes.map((process) => (process.threads.includes('A') ? { ...process, ...change } : process)) });

/** A が x に 5 を書く。A の属するプロセスのメモリだけが変わる。 */
export const write = (state) => update(state, { x: 5 });
/** A がメモリの不正な読み書きを起こす。OS は A の属するプロセス全体を終わらせる。 */
export const crash = (state) => update(state, { alive: false });

/** スレッドから見える x の値。プロセスが終わっていれば null。 */
export function seen(state, thread) {
  const process = state.processes.find(({ threads }) => threads.includes(thread));
  return process.alive ? process.x : null;
}
