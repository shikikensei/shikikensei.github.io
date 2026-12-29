import { LANTERNS as STOCK, LOCKED, OVERLAPPED, runCounters } from '../model.js';
import { label, tile, wire } from '../draw.js';
import { mix, ramp } from '../timeline.js';

const overlapped = runCounters(OVERLAPPED);
const locked = runCounters(LOCKED);
const wrong = overlapped.at(-1).stock;
const right = locked.at(-1).stock;
const LANES = ['1', '2'];
const KINDS = [['read', '読む'], ['subtract', '1を引く'], ['write', '書く']];
const laneX = (i) => 14 + i * 186;

/** 手順ごとの開始時刻。[場面の番号, 場面が始まってからの秒数]。 */
const OVERLAPPED_AT = [[1, 0.6], [1, 1.6], [1, 3.4], [1, 3.9], [2, 0.6], [2, 2.4]];
const LOCKED_AT = [[3, 2.2], [3, 4], [4, 0.6], [4, 3], [4, 4.6], [4, 5.8]];

export default {
  id: 'lock',
  title: '同時の書き込み',
  term: '排他制御（ロック）',
  steps: [
    { name: '2つの窓口', sec: 6, text: `ランタンの在庫は${STOCK}個です。2つの窓口が、1個ずつ、ほぼ同時に貸します。残りは${right}個になるはずです。` },
    { name: '同じ値を読む', sec: 6, text: `どちらの窓口も在庫の${STOCK}を読み、手元で1を引きます。相手が処理中であることは分かりません。` },
    { name: '後から上書き', sec: 7, text: `両方が${wrong}を書きます。窓口1の書き込みが上書きされ、2個貸したのに在庫は1個しか減りません。` },
    { name: 'ロックして待たせる', sec: 7, text: '先に着いた窓口1が、在庫の記録をロックします。窓口2は、ロックが外れるまで読まずに待ちます。' },
    { name: '1つずつ処理', sec: 9, text: `窓口1が${locked[2].stock}を書いてロックを外します。続いて窓口2がその${locked[2].stock}を読み、1を引いて${right}を書きます。` },
  ],
  notes: [
    '失われた1個分の変更は、更新の喪失（ロストアップデート）と呼ばれます。',
    'SQLで「在庫 = 在庫 − 1」と書くと、読み取りから書き込みまでをデータベースが1つの更新として扱います。値をいったんプログラムに読み込み、計算してから書き戻すときに、図のような上書きが起こります。',
    '待たせる代わりに、書き込むときに値が変わっていないかを確かめ、変わっていればやり直す方法もあります。この方法を楽観的ロックと呼びます。',
  ],
  build(svg) {
    LANES.forEach((_, i) => wire(svg, `M${laneX(i) + 73} 160V126H${i ? 214 : 146}V104`));
    const stock = tile(svg, { x: 105, y: 28, w: 150, h: 76, r: 8 });
    label(svg, { x: 180, y: 50, text: 'ランタンの在庫', size: 13, tone: 'muted' });
    const stockValue = label(svg, { x: 180, y: 90, size: 34 });
    const lock = tile(svg, { x: 117, y: 6, w: 126, h: 24, state: 'log', size: 13, r: 12 });
    const lanes = LANES.map((name, i) => {
      tile(svg, { x: laneX(i), y: 160, w: 146, h: 176, state: 'frame', r: 8 });
      return {
        head: tile(svg, { x: laneX(i) + 8, y: 168, w: 130, h: 30, text: `窓口${name}`, size: 15 }),
        rows: KINDS.map(([, text], k) => ({
          text,
          tile: tile(svg, { x: laneX(i) + 8, y: 206 + k * 41, w: 130, h: 34, size: 15 }),
        })),
      };
    });
    const tokens = LANES.map(() => tile(svg, { w: 44, h: 28, state: 'on', size: 17, r: 14 }));
    const result = tile(svg, { x: 14, y: 350, w: 332, h: 48, size: 16 });

    return (at) => {
      const second = at(3) >= 0;
      const run = second ? locked : overlapped;
      const times = second ? LOCKED_AT : OVERLAPPED_AT;
      const elapsed = times.map(([step, sec]) => at(step) - sec);
      /* 読む、書くは、値が届いた時点（開始の0.8秒後）で終わりとする。 */
      const finished = run.map(({ action }, i) => elapsed[i] >= (action.endsWith('subtract') ? 0 : 0.8));
      const last = finished.lastIndexOf(true);
      stockValue.text(last < 0 ? STOCK : run[last].stock);

      lanes.forEach(({ head, rows }, lane) => {
        const name = LANES[lane];
        rows.forEach(({ text, tile: item }, k) => {
          const i = run.findIndex(({ action }) => action === `${name}:${KINDS[k][0]}`);
          const value = run[i].hand[name];
          item.text(finished[i] ? `${text}　${value}` : text);
          item.state(finished[i] ? (elapsed[i] < 1.4 ? 'on' : 'read') : 'plain');
        });
        const waiting = second && lane === 1 && at(3) > 2.6 && at(4) < 2.2;
        head.text(waiting ? `窓口${name}　待機中` : `窓口${name}`).state(waiting ? 'ghost' : 'bare');
      });

      tokens.forEach((token, lane) => {
        const i = run.findIndex(({ action }, index) =>
          action.startsWith(LANES[lane]) && !action.endsWith('subtract') && elapsed[index] >= 0 && elapsed[index] < 0.8);
        token.alpha(i < 0 ? 0 : 1);
        if (i < 0) return;
        const reading = run[i].action.endsWith('read');
        const p = ramp(elapsed[i], 0, 0.8);
        const q = reading ? p : 1 - p;
        token.text(run[i].hand[LANES[lane]]);
        token.at(mix(158, laneX(lane) + 51, q), mix(76, reading ? 209 : 291, q));
      });

      const holder = at(4) >= 2 ? (at(4) < 7 ? 2 : 0) : at(3) >= 1 ? 1 : 0;
      lock.alpha(holder && second ? 1 : 0).text(`窓口${holder}がロック中`);
      const lost = !second && at(2) > 3.2;
      const correct = second && at(4) > 7;
      stock.state(lost ? 'bad-line' : correct ? 'good-line' : holder && second ? 'log-line' : 'plain');
      stockValue.tone(lost ? 'bad' : correct ? 'good' : 'ink');
      result.alpha(lost || correct ? 1 : 0).state(lost ? 'bad' : 'good');
      result.text(lost ? `2個貸して、在庫の記録は${wrong}個` : `2個貸して、在庫の記録は${right}個`);
    };
  },
};
