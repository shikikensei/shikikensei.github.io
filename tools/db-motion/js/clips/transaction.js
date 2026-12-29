import { accounts, AMOUNT, total, transfer } from '../model.js';
import { group, label, tile, wire } from '../draw.js';
import { mix, ramp, visible } from '../timeline.js';

const yen = (value) => `${value.toLocaleString('ja-JP')}円`;
const before = total(accounts);
const half = transfer(1);

export default {
  id: 'transaction',
  title: '全部書くか取り消すか',
  term: 'トランザクション',
  steps: [
    { name: '送金に必要な書き込み', sec: 6, text: `AさんからBさんに${yen(AMOUNT)}を送ります。Aさんの残高を減らし、Bさんの残高を増やす、2回の書き込みが必要です。` },
    { name: '途中で停止', sec: 7, text: `1回目を書いた直後に機械が止まりました。Aさんの残高だけが減り、合計が${yen(before - total(half))}足りません。` },
    { name: '2回の書き込みをまとめる', sec: 6, text: '2回の書き込みを、トランザクションという1つのまとまりにします。確定するまでは、仮の変更として扱います。' },
    { name: '停止と取り消し', sec: 8, text: '同じところで止まっても、確定していない変更は取り消されます。残高は、送金を始める前に戻ります。これがロールバックです。' },
    { name: 'やり直しと確定', sec: 9, text: '送金を最初からやり直します。2回とも書けたところで確定すると、両方の変更がまとめて残ります。これがコミットです。' },
  ],
  notes: [
    '途中の状態は、確定するまでほかの利用者からは見えません。',
    '確定した変更は、直後に機械が止まっても失われません。確定を知らせる前に、変更の内容をログに書いてあるためです。',
  ],
  build(svg) {
    const tasks = ['Aさんの残高を減らす', 'Bさんの残高を増やす'].map((text, i) =>
      tile(svg, { x: 50, y: 16 + i * 40, w: 260, h: 32, text: `${i + 1}　${text}`, size: 15 }));
    const boundary = tile(svg, { x: 6, y: 136, w: 348, h: 150, state: 'ghost', r: 8 });
    const boundaryName = label(svg, { x: 180, y: 128, size: 14, tone: 'hit' });
    wire(svg, 'M150 222H210');
    const cards = ['Aさん', 'Bさん'].map((name, i) => {
      const x = 16 + i * 184;
      const card = tile(svg, { x, y: 176, w: 144, h: 92, r: 8 });
      label(svg, { x: x + 72, y: 202, text: name, tone: 'muted' });
      return { card, value: label(svg, { x: x + 72, y: 242, size: 24 }) };
    });
    const money = tile(svg, { w: 84, h: 30, text: yen(AMOUNT), state: 'on', size: 16, r: 15 });
    const sum = tile(svg, { x: 60, y: 304, w: 240, h: 40, size: 18 });
    const verdict = label(svg, { x: 180, y: 376, size: 17 });
    const crash = group(svg);
    tile(crash.element, { x: 6, y: 136, w: 348, h: 150, state: 'veil', r: 8 });
    tile(crash.element, { x: 125, y: 150, w: 110, h: 34, text: '機械が停止', state: 'bad', size: 16 });

    /* 1回の送金の動き。t はその送金を始めてからの秒数、stop は1回目の直後に止まるかどうか。 */
    const run = (t, stop) => ({
      done: t < 0.8 ? 0 : t < 2.6 || stop ? 1 : 2,
      move: stop ? ramp(t, 0.8, 1.5) * 0.45 : ramp(t, 0.8, 2.6),
      carrying: t >= 0.8 && t < 2.6,
    });

    return (at) => {
      const [, first, bundle, second, third] = [0, 1, 2, 3, 4].map(at);
      let state = { done: 0, move: 0, carrying: false };
      let tentative = false;
      let rolledBack = false;
      let stopped = 0;
      if (third >= 0) {
        state = run(third - 0.6, false);
        tentative = third < 5;
      } else if (second >= 0) {
        rolledBack = second > 4.2;
        state = rolledBack ? { done: 0, move: 0, carrying: false } : run(second - 0.2, true);
        tentative = !rolledBack;
        stopped = visible(second, 1.9, 4.2);
      } else if (bundle >= 0) {
        tentative = false;
      } else if (first >= 0) {
        state = run(first - 0.2, true);
        stopped = visible(first, 1.9, 4);
      }
      if (stopped > 0) state.carrying = false;
      const balance = transfer(state.done, { rollback: rolledBack });
      const broken = first > 1.9 && bundle < 0;
      const committed = third >= 5;

      tasks.forEach((item, i) => item.state(state.done > i ? (tentative ? 'on' : broken ? 'read' : 'good') : 'plain'));
      const states = [balance.a !== accounts.a, balance.b !== accounts.b];
      cards.forEach(({ card, value }, i) => {
        value.text(yen(i === 0 ? balance.a : balance.b)).tone(states[i] && tentative ? 'hit' : 'ink');
        card.state(states[i] ? (tentative ? 'tentative' : broken ? 'bad-line' : committed ? 'good-line' : 'on-line') : 'plain');
      });
      money.alpha(state.carrying ? 1 : 0).at(mix(46, 230, state.move), 152 - Math.sin(state.move * Math.PI) * 14);

      boundary.alpha(ramp(bundle, 0.4, 1)).state(committed ? 'good-line' : 'ghost');
      boundaryName.alpha(ramp(bundle, 0.4, 1)).tone(committed ? 'good' : 'hit');
      boundaryName.text(committed ? 'コミット（確定）' : rolledBack ? 'ロールバック（取り消し）' : tentative && state.done > 0 ? 'トランザクション（未確定）' : 'トランザクション');
      crash.alpha(stopped);

      const amount = total(balance);
      const moving = tentative && state.done === 1;
      sum.text(moving ? '合計　処理の途中' : `合計　${yen(amount)}`).state(broken ? 'bad' : committed || rolledBack ? 'good' : 'bare');
      verdict.alpha(broken || rolledBack || committed ? 1 : 0).tone(broken ? 'bad' : 'good');
      verdict.text(broken ? `${yen(before - amount)}が消えた` : rolledBack ? '送金の前と同じ' : '送金の完了');
    };
  },
};
