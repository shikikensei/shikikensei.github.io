/** 時間の流れを横に取り、論理プロセッサまたはスレッドごとに1行で示す図。 */
import { h } from './dom.js';

const STATES = {
  run: (id) => `${id}を実行`,
  lock: (id) => `${id}がロックを持って実行`,
  switch: () => '切り替え',
  wait: (id) => `${id}は通信待ち`,
  blocked: (id) => `${id}はロック待ち`,
  ready: (id) => `${id}は順番待ち`,
  idle: (id) => `${id}は開始前`,
};
const LEGEND = { lock: 'ロックの中の処理', switch: '切り替え', wait: '通信待ち', blocked: 'ロック待ち', ready: '順番待ち', idle: '開始前' };
const WITH_LETTER = ['run', 'lock'];
/** 記号を書く区間の、全体に対する最小の割合。390pxの幅で、これより短い区間には文字が収まらない。 */
const MIN_SHARE = 0.045;

/**
 * @param {{ rows: { label: string, spans: { at: number, length: number, thread: string, state: string }[] }[], length: number, label: string }} options
 *   length は横幅にあたる目盛りの数。比べる図どうしで同じ値にすると、長さを見比べられる。
 */
export function gantt({ rows, length, label }) {
  const used = new Set(rows.flatMap(({ spans }) => spans.map(({ state }) => state)));
  const legend = Object.entries(LEGEND).filter(([state]) => used.has(state));
  return h(
    'div',
    { class: 'gantt', role: 'group', 'aria-label': label },
    rows.map((row) => h('div', { class: 'lane' }, h('span', { class: 'lane-name', text: row.label }), track(row, length))),
    h('div', { class: 'lane axis', 'aria-hidden': 'true' }, h('span'), h('span', { class: 'ends' }, h('span', { text: '0' }), h('span', { text: `${length}目盛り` }))),
    legend.length > 0 &&
      h('ul', { class: 'legend' }, legend.map(([state, text]) => h('li', {}, h('i', { class: `key ${state}` }), h('span', { text })))),
  );
}

function track(row, length) {
  const describe = ({ at, length: size, thread, state }) => `${STATES[state](thread)}（${at}〜${at + size}）`;
  const node = h('div', { class: 'track', role: 'img', 'aria-label': `${row.label}：${row.spans.map(describe).join('、') || '使わない'}` });
  node.style.setProperty('--length', length);
  for (const span of row.spans) {
    const letter = WITH_LETTER.includes(span.state) && span.length / length >= MIN_SHARE;
    const block = h('span', { class: `block ${span.state}`, 'data-thread': span.thread, title: describe(span), text: letter ? span.thread : '' });
    block.style.gridColumn = `${span.at + 1} / span ${span.length}`;
    node.append(block);
  }
  return node;
}
