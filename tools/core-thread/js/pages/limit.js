/** 「5 コアを増やす限界」のページ。 */
import { CORES, limit, SHARES, speedup } from '../amdahl.js';
import { canMove, isOver, nextMove, play, start, step } from '../race.js';
import { byThread } from '../sim.js';
import { contention } from '../scenes.js';
import { gantt } from '../gantt.js';
import { all, h, one, options, out, s, segments, view } from '../dom.js';

export function setupLimit() {
  setupAmdahl();
  setupRace();
  setupContention();
}

const times = (value) => `${value.toFixed(1)}倍`;

function setupAmdahl() {
  const share = one('#share');
  const cores = one('#cores');
  options(share, SHARES.map((value) => [String(value), `${Math.round(value * 100)}%`]), '0.9');
  options(cores, CORES.map((value) => [String(value), `${value}コア`]), '8');

  const [W, H, left, right, top, bottom] = [360, 220, 34, 14, 20, 30];
  const MAX = 20;
  const x = (count) => left + (Math.log2(count) / Math.log2(CORES.at(-1))) * (W - left - right);
  const y = (value) => H - bottom - (value / MAX) * (H - top - bottom);

  const render = () => {
    const [p, n] = [Number(share.value), Number(cores.value)];
    const [value, most] = [speedup(p, n), limit(p)];
    out('amdahlResult').textContent = `${n}コアで${times(value)}の速さです。コアをいくら増やしても、${Math.round(most)}倍は超えません。`;
    const line = Array.from({ length: 61 }, (_, i) => 2 ** (i / 10)).map((count) => `${x(count).toFixed(1)},${y(speedup(p, count)).toFixed(1)}`);
    view('amdahl').replaceChildren(
      ...[0, 5, 10, 15, 20].flatMap((tick) => [
        s('line', { class: 'grid', x1: left, x2: W - right, y1: y(tick), y2: y(tick) }),
        s('text', { x: left - 6, y: y(tick) + 4, 'text-anchor': 'end', text: tick }),
      ]),
      ...CORES.map((count) => s('text', { x: x(count), y: H - bottom + 16, 'text-anchor': 'middle', text: count })),
      s('text', { x: W - right, y: H - 1, 'text-anchor': 'end', text: 'コア数' }),
      s('text', { x: 2, y: 10, text: '速さ（倍）' }),
      s('line', { class: 'limit', x1: left, x2: W - right, y1: y(most), y2: y(most) }),
      s('text', { class: 'strong', x: left + 6, y: y(most) + (most > 18 ? 14 : -5), text: `上限 ${Math.round(most)}倍` }),
      s('polyline', { class: 'curve', points: line.join(' ') }),
      s('circle', { class: 'dot', cx: x(n), cy: y(value), r: 5 }),
    );
    view('amdahl').setAttribute('aria-label', `コア数と速さの関係。${CORES.map((count) => `${count}コアで${times(speedup(p, count))}`).join('、')}`);
  };
  /* 図の上を指すと、最も近いコア数を選ぶ。 */
  view('amdahl').addEventListener('pointermove', (event) => {
    const box = view('amdahl').getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * W;
    const nearest = CORES.reduce((best, count) => (Math.abs(x(count) - at) < Math.abs(x(best) - at) ? count : best));
    if (String(nearest) === cores.value) return;
    cores.value = String(nearest);
    render();
  });
  for (const field of [share, cores]) field.addEventListener('change', render);
  render();
}

function setupRace() {
  let state;
  const buttons = all('[data-step]');
  const show = () => {
    out('count').textContent = state.count;
    for (const id of ['A', 'B']) out(`copy${id}`).textContent = state.threads[id].copy ?? 'なし';
    out('raceLog').replaceChildren(...state.log.map(({ id, text }) => h('li', {}, h('b', { class: 'block', 'data-thread': id, text: id }), h('span', { text }))));
    for (const button of buttons) {
      const id = button.dataset.step;
      const move = nextMove(state, id);
      button.disabled = !canMove(state, id);
      button.textContent = move === null ? `${id}は完了` : canMove(state, id) ? `${id}：${move}` : `${id}：ロック待ち`;
    }
    const result = out('raceResult');
    const lost = isOver(state) && state.count !== 2;
    result.textContent = !isOver(state)
      ? '2つのスレッドが1ずつ足すので、正しい結果は2です。'
      : lost
        ? `結果は${state.count}です。片方の足し算が失われました。`
        : '結果は2です。正しく数えられました。';
    result.classList.toggle('bad', lost);
  };
  const reset = () => {
    state = start(locked() === 'yes');
    show();
  };
  const locked = segments('locked', 'no', reset);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      state = step(state, button.dataset.step);
      show();
    });
  }
  one('[data-race="reset"]').addEventListener('click', reset);
  one('[data-race="lose"]').addEventListener('click', () => {
    state = play(state.locked, state.locked ? 'AABABABABBBBB' : 'ABABAB');
    show();
  });
  reset();
}

function setupContention() {
  const select = one('#locked-part');
  options(select, [0, 1, 2, 3].map((value) => [String(value), `${value * 25}%`]), '1');
  const longest = contention(3).length;
  const render = () => {
    const result = contention(Number(select.value));
    out('contentionResult').textContent = `4コアで${result.length}目盛りかかります。1コアの${result.alone}目盛りと比べて、${times(result.speedup)}の速さです。`;
    view('contention').replaceChildren(
      gantt({ rows: byThread(result, result.list, result.list.map(({ id }) => `スレッド${id}`)), length: longest, label: 'スレッドごとの状態' }),
    );
  };
  select.addEventListener('change', render);
  render();
}
