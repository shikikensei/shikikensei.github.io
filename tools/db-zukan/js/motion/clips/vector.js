import { gear, searches } from '../../data.js';
import { MAP, place, queryLayout } from '../../map.js';
import { matchWords, nearest } from '../../operations.js';
import { group, label, node, tile, wire } from '../draw.js';
import { mix, ramp } from '../timeline.js';

const warm = searches.find(({ id }) => id === 'warm');
const word = searches.find(({ id }) => id === 'word');
const HITS = 3;
const warmHits = nearest(gear, warm.pos, HITS);
const wordHits = nearest(gear, word.pos, HITS);
const far = wordHits.at(-1).item;
const matched = matchWords(gear, warm.text).length;
const TOP = 60;
const spot = (pos) => {
  const [x, y] = place(pos);
  return [x, y + TOP];
};
const pixels = (query, item) => Math.hypot(place(query)[0] - place(item.pos)[0], place(query)[1] - place(item.pos)[1]);
const numbers = (pos) => `[${pos.map((value) => value.toFixed(2)).join(', ')}]`;
const listAt = (i) => [14 + (i % 2) * 170, 76 + Math.floor(i / 2) * 52];
const EACH = 0.62;

export default {
  id: 'vector',
  title: '意味の近さで探す',
  term: 'ベクトル型',
  steps: [
    { name: '文字の一致で探す', sec: 8, text: `「${warm.text}」と入力されました。同じ文字の並びを持つ用品はないので、結果は${matched}件です。` },
    { name: '意味を数に置き換える', sec: 10, text: '用品の説明をAIに渡し、数の組（ベクトル）に置き換えます。図では2つの数を位置として描きます。用途の似た用品は近くに集まります。' },
    { name: '質問も数に置き換える', sec: 6, text: '質問も同じAIで数の組に置き換え、同じ図に置きます。' },
    { name: '近い順に返す', sec: 8, text: `質問から近い順に${HITS}件を選びます。${warmHits.map(({ item }) => item.name).join('、')}が見つかりました。` },
    { name: '近い候補と正しい答え', sec: 8, text: `「${word.text}」で探すと、${far.name}も${HITS}件に入ります。決めた件数を近い順に返すので、質問から遠いものも混ざります。` },
  ],
  notes: [
    '実際のベクトルは、数百個から数千個の数を持ちます。図は2個に減らした模型で、位置は手で決めました。',
    '件数が多い場合は、近くにありそうなものだけを調べる索引を使い、近似の結果を返すことがあります。',
    '見つかった候補の予約や在庫の変更は、番号で1件を特定できるリレーショナル型で行います。',
  ],
  build(svg) {
    const ask = tile(svg, { x: 14, y: 12, w: 332, h: 36, state: 'on', size: 15 });
    const frame = tile(svg, { x: 4, y: TOP, w: MAP.width - 8, h: MAP.height, state: 'frame', r: 8 });
    const ring = node(svg, 'circle', { class: 'ring' });
    const links = gear.map(() => wire(svg, 'M0 0', 'on'));
    const points = gear.map((item) => {
      const [x, y] = spot(item.pos);
      return {
        item,
        dot: tile(svg, { x: x - 6, y: y - 6, w: 12, h: 12, r: 6 }),
        name: label(svg, { x, y: y - 11, text: item.name, size: 13, halo: true }),
      };
    });
    /* 先に動く用品が手前に来るように、後ろの用品から描く。 */
    const cards = gear.toReversed().map((item) => tile(svg, { w: 162, h: 42, text: item.name })).reverse();
    const vectorTile = tile(svg, { x: 60, y: 376, w: 240, h: 32, state: 'log' });
    const query = tile(svg, { w: 16, h: 16, r: 2, state: 'log' });
    const queryName = label(svg, { x: 0, y: 0, text: '質問', size: 14, tone: 'accent', halo: true });
    const answers = warmHits.map((_, i) => tile(svg, { x: 14 + i * 112, y: 374, w: 108, h: 34, size: 13 }));
    const none = tile(svg, { x: 90, y: 352, w: 180, h: 40, state: 'bad', size: 16 });

    return (at) => {
      const [match, convert, place2, near, wrong] = [0, 1, 2, 3, 4].map(at);
      const second = wrong >= 0;
      const current = second ? word : warm;
      const hits = second ? wordHits : warmHits;
      ask.text(convert >= 0 && place2 < 0 ? '用品の説明を数に置き換える' : `「${current.text}」`).state(convert >= 0 && place2 < 0 ? 'bare' : 'on');

      const checking = Math.floor((match - 1.2) / 0.42);
      const index = Math.floor((convert - 1) / EACH);
      const local = convert - 1 - index * EACH;
      frame.alpha(ramp(convert, 0.2, 0.8));
      cards.forEach((card, i) => {
        const [x0, y0] = listAt(i);
        const [x1, y1] = spot(gear[i].pos);
        const start = 1 + i * EACH;
        const p = ramp(convert, start, start + 0.7);
        card.alpha(1 - ramp(convert, start + 0.45, start + 0.7)).at(mix(x0, x1 - 81, p), mix(y0, y1 - 21, p));
        card.state(convert >= start ? 'log' : convert >= 0 ? 'plain' : i === checking ? 'on' : i < checking ? 'read' : 'plain');
      });
      none.alpha(convert < 0 ? ramp(match, 5.6, 6) : 0).text(`一致　${matched}件`);
      vectorTile.alpha(convert >= 1 && place2 < 0 && index < gear.length && local < EACH ? 1 : place2 >= 0.6 && near < 0 ? 1 : 0);
      vectorTile.text(place2 >= 0 ? `質問 = ${numbers(warm.pos)}` : `${gear[Math.max(0, Math.min(gear.length - 1, index))].name} = ${numbers(gear[Math.max(0, Math.min(gear.length - 1, index))].pos)}`);

      const { x, y, label: at2 } = queryLayout(current.pos, gear);
      const drop = second ? ramp(wrong, 0.4, 1.2) : ramp(place2, 1, 2.4);
      query.alpha(place2 >= 1 ? 1 : 0).at(mix(172, x - 8, drop), mix(30, y + TOP - 8, drop));
      queryName.at(at2.x, at2.y + TOP).alpha(drop === 1 ? 1 : 0);

      const t = second ? wrong - 1.4 : near - 0.5;
      const distances = hits.map(({ item }) => pixels(current.pos, item));
      const limit = distances.at(-1) + 6;
      const radius = t < 0 ? 0 : limit * Math.min(1, t / 3.6);
      ring.setAttribute('cx', x);
      ring.setAttribute('cy', y + TOP);
      ring.setAttribute('r', radius);
      ring.setAttribute('opacity', radius > 0 ? 1 : 0);
      points.forEach(({ item, dot, name }, i) => {
        const rank = hits.findIndex((hit) => hit.item === item);
        const hit = rank >= 0 && radius >= distances[rank];
        const shown = ramp(convert, 1 + i * EACH + 0.45, 1 + i * EACH + 0.7);
        dot.alpha(shown).state(hit ? 'on' : 'plain');
        name.alpha(shown).tone(hit ? 'hit' : 'ink');
        const [px, py] = spot(item.pos);
        links[i].path(`M${x} ${y + TOP}L${px} ${py}`).draw(hit ? 1 : 0);
      });
      answers.forEach((answer, i) => {
        const hit = near >= 0 && radius >= distances[i];
        answer.alpha(hit ? 1 : 0).text(`${i + 1}　${hits[i].item.name}`).state(second && i === HITS - 1 ? 'read' : 'good');
      });
    };
  },
};
