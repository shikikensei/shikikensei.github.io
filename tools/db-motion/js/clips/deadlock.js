import { findCycle } from '../model.js';
import { label, node, tile, wire } from '../draw.js';
import { linear, mix, ramp } from '../timeline.js';

const NAMES = { p1: '処理1', p2: '処理2' };
/* 図のひし形の頂点。上と下が処理、左と右が記録。 */
const POINTS = { p1: [180, 72], sales: [286, 206], p2: [180, 340], stock: [74, 206] };
const LOOP = ['p1', 'sales', 'p2', 'stock', 'p1'];
const cycle = findCycle({ stock: 'p1', sales: 'p2' }, { p1: 'sales', p2: 'stock' });

export default {
  id: 'deadlock',
  title: '互いに待ち続ける処理',
  term: 'デッドロック',
  steps: [
    { name: '2つの記録を使う処理', sec: 6, text: '処理1は在庫、売上の順に、処理2は売上、在庫の順に書き込みます。どちらも、使う記録をロックします。' },
    { name: '1つずつロック', sec: 5, text: '処理1が在庫を、処理2が売上をロックしました。ここまでは、どちらも問題なく進みます。' },
    { name: '互いに待つ', sec: 7, text: '処理1は次に売上を、処理2は在庫を使おうとします。どちらも相手がロックしているので、待ちに入ります。' },
    { name: '循環の検出', sec: 7, text: '待つ相手をたどると、元の処理に戻ります。放っておくと終わらないので、データベースがこの循環を見つけます。' },
    { name: '片方の取り消し', sec: 9, text: '処理2を取り消し、ロックを外します。処理1は売上を使って完了します。取り消された処理2は、後でやり直します。' },
    { name: '順番をそろえる', sec: 9, text: '両方が在庫、売上の順にロックすれば、後から来た処理が在庫で待つだけです。循環が起きないので、順に完了します。' },
  ],
  notes: [
    'どちらの処理が取り消されるかは、製品と状況によって変わります。使う側のプログラムは、どちらが取り消されてもやり直せるように作ります。',
    '循環を調べずに、待ち時間の上限を決めて取り消す方法もあります。',
  ],
  build(svg) {
    const edges = {};
    for (const p of ['p1', 'p2']) for (const r of ['stock', 'sales']) {
      const [x0, y0] = POINTS[p];
      const [x1, y1] = POINTS[r];
      const middle = [mix(x0, x1, 0.5), mix(y0, y1, 0.5)];
      edges[p + r] = {
        line: wire(svg, `M${x0} ${y0}L${x1} ${y1}`),
        tag: tile(svg, { x: middle[0] - 33, y: middle[1] - 12, w: 66, h: 24, size: 13, r: 12 }),
      };
    }
    const dot = node(svg, 'circle', { r: 8, class: 'dot' });
    const processes = Object.fromEntries(['p1', 'p2'].map((p) => {
      const [x, y] = POINTS[p];
      return [p, tile(svg, { x: x - 80, y: y - 21, w: 160, h: 42, size: 16, r: 8 })];
    }));
    const records = Object.fromEntries([['stock', '在庫の記録'], ['sales', '売上の記録']].map(([r, text]) => {
      const [x, y] = POINTS[r];
      return [r, tile(svg, { x: x - 60, y: y - 27, w: 120, h: 54, text, size: 15 })];
    }));
    const center = label(svg, { x: 180, y: 211, size: 15, tone: 'bad' });
    const orderTags = { p1: label(svg, { x: 180, y: 36, size: 13, tone: 'muted' }), p2: label(svg, { x: 180, y: 384, size: 13, tone: 'muted' }) };

    return (at) => {
      const [, first, wait, detect, cancel, ordered] = [0, 1, 2, 3, 4, 5].map(at);
      /* 線の状態。hold はロック中、wait は待ち。 */
      const edge = { p1stock: '', p1sales: '', p2stock: '', p2sales: '' };
      const status = { p1: '', p2: '' };
      let looping = false;
      if (ordered >= 0) {
        if (ordered > 0.8 && ordered < 4.8) edge.p1stock = 'hold';
        if (ordered > 1.6 && ordered < 4.8) [edge.p2stock, status.p2] = ['wait', '待機'];
        if (ordered > 2.8 && ordered < 4.8) edge.p1sales = 'hold';
        if (ordered >= 4.8) status.p1 = '完了';
        if (ordered >= 5.2 && ordered < 7.4) edge.p2stock = 'hold';
        if (ordered >= 6 && ordered < 7.4) edge.p2sales = 'hold';
        if (ordered >= 7.4) status.p2 = '完了';
      } else {
        if (first > 0.6 && cancel < 4) edge.p1stock = 'hold';
        if (first > 1.8 && cancel < 1) edge.p2sales = 'hold';
        if (wait > 0.8 && cancel < 1.8) [edge.p1sales, status.p1] = ['wait', '待機'];
        if (wait > 2.4 && cancel < 1) [edge.p2stock, status.p2] = ['wait', '待機'];
        looping = detect > 0.6 && cancel < 1 && cycle.length > 1;
        if (cancel >= 1) status.p2 = '取り消し';
        if (cancel >= 1.8 && cancel < 4) edge.p1sales = 'hold';
        if (cancel >= 4) status.p1 = '完了';
        if (cancel >= 5) status.p2 = 'やり直し';
        if (cancel >= 5 && cancel < 7.8) edge.p2sales = 'hold';
        if (cancel >= 6.2 && cancel < 7.8) edge.p2stock = 'hold';
        if (cancel >= 7.8) status.p2 = '完了';
      }

      for (const [key, { line, tag }] of Object.entries(edges)) {
        const state = edge[key];
        if (state === 'wait') line.dashed().state(looping ? 'bad' : 'on');
        else line.draw(state ? 1 : 0).state(looping ? 'bad' : 'log');
        tag.alpha(state ? 1 : 0).text(state === 'wait' ? '待ち' : 'ロック').state(state === 'wait' ? 'on' : 'log');
      }
      for (const [p, item] of Object.entries(processes)) {
        item.text(status[p] ? `${NAMES[p]}　${status[p]}` : NAMES[p]);
        item.state({ 完了: 'good', 取り消し: 'bad', 待機: 'on' }[status[p]] ?? 'plain');
      }
      for (const [r, item] of Object.entries(records)) {
        item.state(edge[`p1${r}`] === 'hold' || edge[`p2${r}`] === 'hold' ? 'log-line' : 'plain');
      }
      orderTags.p1.text('在庫 → 売上 の順');
      orderTags.p2.text(ordered >= 0 ? '在庫 → 売上 の順' : '売上 → 在庫 の順').tone(ordered >= 0 ? 'good' : 'muted');

      const lap = (linear(detect, 0.6, 6.6) * 2 % 1) * 4;
      const leg = Math.min(3, Math.floor(lap));
      const [x0, y0] = POINTS[LOOP[leg]];
      const [x1, y1] = POINTS[LOOP[leg + 1]];
      dot.setAttribute('cx', mix(x0, x1, lap - leg));
      dot.setAttribute('cy', mix(y0, y1, lap - leg));
      dot.setAttribute('opacity', looping ? 1 : 0);
      center.alpha(looping ? ramp(detect, 2.4, 3) : 0).text('待ちが循環');
    };
  },
};
