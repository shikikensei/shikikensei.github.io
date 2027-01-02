/** 「6 Pythonのスレッド」のページ。 */
import { byThread } from '../sim.js';
import { JOBS, METHODS, python } from '../scenes.js';
import { gantt } from '../gantt.js';
import { h, one, options, out, segments, view } from '../dom.js';

export function setupPython() {
  const select = one('#method');
  options(select, METHODS.map(({ id, name }) => [id, name]), 'threads');
  const render = () => {
    const jobId = job();
    const results = METHODS.map((method) => ({ ...method, ...python(jobId, method.id) }));
    const longest = Math.max(...results.map(({ length }) => length));
    const chosen = results.find(({ id }) => id === select.value);
    out('pythonResult').textContent = `${JOBS[jobId].name}の仕事4つが、${chosen.length}目盛りで終わります。`;
    view('python').replaceChildren(
      gantt({ rows: byThread(chosen, chosen.list, chosen.list.map(({ id }) => `仕事${id}`)), length: longest, label: '仕事ごとの状態' }),
    );
    view('methods').replaceChildren(
      ...results.map(({ id, name, length }) => {
        const bar = h('i');
        bar.style.width = `${(length / longest) * 100}%`;
        return h('tr', { class: id === chosen.id && 'chosen' }, h('th', { scope: 'row', text: name }), h('td', { class: 'number', text: length }), h('td', { class: 'bar' }, bar));
      }),
    );
  };
  const job = segments('job', 'compute', render);
  select.addEventListener('change', render);
  render();
}
