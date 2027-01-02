/** 「はじめに」と「1 コアの中身」のページ。 */
import { CPUS, coreCount, threadCount } from '../cpus.js';
import { LOADS, runCore, WIDTH } from '../slots.js';
import { h, one, options, out, segments, view } from '../dom.js';

export function setupStart() {
  const select = one('#cpu');
  options(select, CPUS.map(({ id, name }) => [id, name]));
  const render = () => {
    const cpu = CPUS.find(({ id }) => id === select.value);
    const [cores, threads] = [coreCount(cpu), threadCount(cpu)];
    out('cpuResult').textContent = `コアは${cores}個、論理プロセッサは${threads}個です。仕様表には「${cores}コア${threads}スレッド」と書かれます。`;
    view('cpu').replaceChildren(
      ...cpu.groups.map((group) =>
        h(
          'div',
          {},
          cpu.groups.length > 1 && h('h3', { text: `${group.name}：${group.cores}個` }),
          h('div', { class: 'chips' }, Array.from({ length: group.cores }, () => h('div', { class: 'chip' }, Array.from({ length: group.threads }, () => h('i'))))),
        ),
      ),
    );
  };
  select.addEventListener('change', render);
  render();

  const count = navigator.hardwareConcurrency;
  out('device').textContent = count
    ? `この端末のブラウザが答えた論理プロセッサの数は${count}個です。`
    : 'このブラウザは、論理プロセッサの数を答えません。';
}

const MODES = { single: '1コア1スレッド', smt: '1コア2スレッド', dual: '2コア2スレッド' };

export function setupCore() {
  const select = one('#load');
  options(select, Object.entries(LOADS).map(([id, { name }]) => [id, name]));
  const render = () => {
    const mode = currentMode();
    const base = runCore(select.value, 'single');
    const result = runCore(select.value, mode);
    const gain = (base.length / result.length).toFixed(2);
    out('slotResult').textContent =
      `${MODES[mode]}：2つのスレッドが${result.length}サイクルで終わります。` + (mode === 'single' ? '' : `1コア1スレッドの${base.length}サイクルと比べて、${gain}倍の速さです。`);
    view('slots').replaceChildren(
      ...result.cores.map((cycles, i) => {
        const grid = h('div', { class: 'slots', role: 'img', 'aria-label': `コア${i + 1}の実行欄。${cycles.length}サイクル` });
        grid.style.setProperty('--length', base.length);
        cycles.forEach((cells, at) => {
          for (let row = 0; row < WIDTH; row += 1) {
            const id = cells[row] === undefined ? null : 'AB'[cells[row]];
            const cell = h('span', { class: id ? 'block run' : 'hole', 'data-thread': id, text: id ?? '' });
            cell.style.gridArea = `${row + 1} / ${at + 1}`;
            grid.append(cell);
          }
        });
        return h('div', {}, h('h3', { text: result.cores.length > 1 ? `コア${i + 1}` : 'コア' }), grid);
      }),
    );
    out('slotUsage').textContent = `実行欄の使用率は${Math.round(result.usage * 100)}%です。`;
  };
  const currentMode = segments('mode', 'single', render);
  select.addEventListener('change', render);
  render();
}
