import { companions, members } from '../../data.js';
import { reach } from '../../operations.js';
import { edgesPerHop, memberName } from '../model.js';
import { group, label, tile, wire } from '../draw.js';
import { ramp } from '../timeline.js';

const START = 1;
const HOPS = 3;
const distance = reach(companions, START, HOPS);
const edgeCounts = edgesPerHop(companions, distance, HOPS);
const lines = edgeCounts.reduce((sum, value) => sum + value, 0);
const rows = companions.length * HOPS;
const POINTS = { 1: [38, 118], 2: [112, 50], 3: [112, 186], 4: [196, 50], 5: [196, 186], 6: [280, 50], 7: [280, 186], 8: [322, 118] };
const SCAN = 0.32;
const HOP = 2.9;

export default {
  id: 'graph',
  title: 'つながりをたどる',
  term: 'グラフ型',
  steps: [
    { name: '同行した会員を結ぶ', sec: 7, text: '一緒に出かけた会員を線で結びます。会員を点、同行の関係を線として、そのまま記録するのがグラフ型です。' },
    { name: '同行者の、そのまた同行者', sec: 9, text: `${memberName(START)}さんから${HOPS}段たどります。それぞれの点が自分の線を持っているので、その線だけを順に見ます。` },
    { name: '同じ記録を表で持つ場合', sec: 10, text: '同じ記録は、会員2人の組の表でも持てます。ただし、1段進むたびに表を最初から読み、相手を探し直します。' },
    { name: '調べた量', sec: 7, text: `グラフ型は線を${lines}回、表は行を${rows}回調べました。店の会員が増えると、表は1段ごとに読む行が増えます。` },
  ],
  notes: [
    '表に索引を付けると、読む行は減ります。その場合も、1段ごとに索引をたどる手間がかかり、段数と相手の数が増えるほど重なります。',
    '線には「いつ」「どこへ」のような情報も付けられます。',
  ],
  build(svg) {
    const edges = companions.map(([a, b]) => wire(svg, `M${POINTS[a].join(' ')}L${POINTS[b].join(' ')}`));
    const nodes = members.map(({ id, name }) => {
      const [x, y] = POINTS[id];
      return { id, tile: tile(svg, { x: x - 28, y: y - 17, w: 56, h: 34, text: name, size: 14, r: 17 }) };
    });
    const hopName = label(svg, { x: 180, y: 123, size: 18, tone: 'hit' });
    const tableLayer = group(svg);
    label(tableLayer.element, { x: 14, y: 236, text: '同行の表', size: 13, anchor: 'start', tone: 'muted' });
    const pairs = companions.map(([a, b], i) =>
      tile(tableLayer.element, { x: 14 + (i % 2) * 168, y: 244 + Math.floor(i / 2) * 28, w: 164, h: 25, text: `${memberName(a)}　${memberName(b)}` }));
    const graphScore = tile(svg, { x: 14, y: 368, w: 163, h: 38 });
    const tableScore = tile(svg, { x: 183, y: 368, w: 163, h: 38 });

    return (at) => {
      const [draw, walk, scan, compare] = [0, 1, 2, 3].map(at);
      const tabular = scan >= 0;
      const t = tabular ? scan - 0.8 : walk - 0.8;
      const span = tabular ? HOP : 2.4;
      const hop = Math.min(HOPS, Math.floor(t / span) + 1);
      const local = t - (hop - 1) * span;
      const reached = t < 0 ? 0 : hop - 1 + (local > (tabular ? 2.6 : 1) ? 1 : 0);
      const level = compare >= 0 ? HOPS : walk < 0 ? -1 : Math.min(HOPS, reached);

      nodes.forEach(({ id, tile: item }, i) => {
        item.alpha(ramp(draw, 0.2 + i * 0.15, 0.6 + i * 0.15));
        const step = distance.get(id);
        item.state(walk < 0 || step === undefined || step > level ? 'plain' : step === 0 ? 'log' : step === level && compare < 0 ? 'on' : 'read');
      });
      edges.forEach((edge, i) => {
        const [a, b] = companions[i].map((id) => distance.get(id) ?? Infinity);
        const step = Math.max(a, b);
        const used = walk >= 0 && step <= level;
        const going = !tabular && t >= 0 && step === hop && local > 0;
        edge.draw(ramp(draw, 2 + i * 0.35, 2.6 + i * 0.35)).state(used || going ? 'on' : 'plain');
      });
      hopName.alpha(walk >= 0 && t >= 0 && compare < 0 ? 1 : 0).text(`${hop}段目`);

      tableLayer.alpha(ramp(scan, 0, 0.4));
      const reading = tabular && compare < 0 && t >= 0 ? Math.floor(local / SCAN) : -1;
      pairs.forEach((pair, i) => {
        const [a, b] = companions[i].map((id) => distance.get(id) ?? Infinity);
        const matches = Math.max(a, b) === hop;
        pair.state(reading < 0 ? 'plain' : i === reading ? 'on' : i < reading ? (matches ? 'good' : 'read') : 'plain');
      });

      const walked = walk < 0 ? 0 : edgeCounts.slice(0, tabular ? HOPS : Math.max(0, reached)).reduce((sum, value) => sum + value, 0);
      graphScore.alpha(ramp(walk, 0, 0.4)).text(`調べた線 ${walked}回`).state(compare >= 0 ? 'good' : 'plain');
      const scanned = compare >= 0 ? rows : t < 0 ? 0 : (hop - 1) * companions.length + Math.min(companions.length, Math.max(0, reading + 1));
      tableScore.alpha(ramp(scan, 0, 0.4)).text(`読んだ行 ${scanned}回`).state(compare >= 0 ? 'read' : 'plain');
    };
  },
};
