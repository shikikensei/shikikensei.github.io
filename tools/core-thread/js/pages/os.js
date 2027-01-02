/** 「2 OSのスレッド」「3 並行と並列」「4 PコアとEコア」のページ。 */
import { crash, seen, start, write } from '../memory.js';
import { byCpu } from '../sim.js';
import { hybrid, HYBRID_CPUS, sharing } from '../scenes.js';
import { gantt } from '../gantt.js';
import { all, h, one, out, segments, view } from '../dom.js';

export function setupOs() {
  let state;
  const show = (message) => {
    out('memoryResult').textContent = message;
    view('memory').replaceChildren(
      ...state.processes.map((process) =>
        h(
          'div',
          { class: process.alive ? 'process' : 'process dead' },
          h('h3', { text: process.alive ? process.name : `${process.name}（終了）` }),
          h('p', { class: 'shared' }, 'メモリ ', h('code', { text: process.alive ? `x = ${process.x}` : '解放済み' })),
          h(
            'div',
            { class: 'threads' },
            process.threads.map((id) => h('div', { class: 'thread' }, h('b', { class: 'block', 'data-thread': id, text: id }), h('span', { text: process.alive ? `見える値は${seen(state, id)}` : '停止' }))),
          ),
        ),
      ),
    );
    for (const button of all('[data-act]')) button.disabled = button.dataset.act !== 'reset' && seen(state, 'A') === null;
  };
  const reset = () => {
    state = start(together() === 'yes');
    show(state.together ? '1つのプロセスの中に、2つのスレッドがあります。' : '2つのプロセスが、スレッドを1つずつ持っています。');
  };
  const together = segments('together', 'yes', reset);
  const actions = {
    write: () => {
      state = write(state);
      const value = seen(state, 'B');
      show(value === 5 ? 'Aが書いた5は、Bからも見えます。' : `Aが5を書いても、Bから見える値は${value}のままです。`);
    },
    crash: () => {
      state = crash(state);
      show(seen(state, 'B') === null ? 'Aの異常で、同じプロセスのBも止まりました。' : 'Aのプロセスは終わりました。別のプロセスにあるBは動き続けます。');
    },
    reset,
  };
  for (const button of all('[data-act]')) button.addEventListener('click', () => actions[button.dataset.act]());
  reset();
}

export function setupSwitch() {
  const fields = ['cpus', 'threads', 'slice'].map((id) => one(`#${id}`));
  const render = () => {
    const [cpus, threads, slice] = fields.map((field) => Number(field.value));
    const result = sharing({ cpus, threads, slice });
    const kind =
      result.concurrent && result.parallel
        ? '並行であり、並列でもあります。'
        : result.concurrent
          ? '並行ですが、並列ではありません。'
          : threads > 1
            ? '1つを終えてから次を始めるため、並行でも並列でもありません。'
            : 'スレッドが1つなので、並行でも並列でもありません。';
    out('shareResult').textContent = `${kind}同時に実行されるスレッドは最大${result.peak}つです。`;
    view('share').replaceChildren(
      gantt({ rows: byCpu(result, Array.from({ length: cpus }, (_, i) => `論理${i + 1}`)), length: result.length, label: '論理プロセッサごとの実行の順序' }),
    );
    out('shareLength').textContent = `${result.length}目盛り`;
    out('shareSwitches').textContent = `${result.switches}回`;
  };
  for (const field of fields) field.addEventListener('change', render);
  render();
}

export function setupHybrid() {
  const longest = Math.max(hybrid('P').length, hybrid('E').length);
  const counters = { P: 0, E: 0 };
  const labels = HYBRID_CPUS.map(({ kind }) => `${kind}コア${(counters[kind] += 1)}`);
  const render = () => {
    const on = heavyOn();
    const result = hybrid(on);
    out('hybridResult').textContent = `重い処理Aは${result.ends.A}目盛りで終わります。`;
    view('hybrid').replaceChildren(gantt({ rows: byCpu(result, labels), length: longest, label: 'コアごとの実行の順序' }));
  };
  const heavyOn = segments('heavy', 'P', render);
  render();
}
