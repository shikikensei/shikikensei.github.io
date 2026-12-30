import { boxOf, BOXES, buildBoxes, joinGear as products, joinRentals as orders, probe } from '../model.js';
import { group, label, tile, wire } from '../draw.js';
import { mix, ramp } from '../timeline.js';

const boxes = buildBoxes(products);
const probes = probe(orders, boxes);
const allPairs = orders.length * products.length;
const boxPairs = probes.reduce((sum, { compared }) => sum + compared.length, 0);
const collided = boxes.find((items) => items.length > 1);

export default {
  id: 'join',
  title: '分けた表をつなぐ',
  term: '結合（JOIN）',
  steps: [
    { name: '品名のない貸出', sec: 6, text: '貸出の表には、用品の番号だけがあります。品名を知るには、用品の表から同じ番号を探してつなぎます。' },
    { name: '全部の組を比べる', sec: 8, text: `いちばん単純な方法は、貸出1件ごとに用品を端から比べることです。${orders.length}件と${products.length}件なら、${allPairs}回比べます。` },
    { name: '箱に分ける', sec: 8, text: `先に用品を箱に入れます。入れる箱は、番号を${BOXES}で割った余りで決めます。同じ番号は、必ず同じ箱になります。` },
    { name: '箱の中だけを見る', sec: 14, text: `貸出にある用品番号も${BOXES}で割り、余りと同じ箱だけを見ます。箱の中で番号を比べ、一致した用品の品名をつなぎます。` },
    { name: '比べた回数', sec: 6, text: `全部の組なら${allPairs}回、箱を使うと${boxPairs}回です。件数が増えるほど、差は大きくなります。` },
  ],
  notes: [
    '箱に分ける方法をハッシュ結合、全部の組を比べる方法を入れ子ループ結合と呼びます。両方の表を並べ替えてから突き合わせる、マージ結合もあります。',
    'どの方法を使うかは、表の大きさや索引の有無から、データベースが選びます。片方の件数が少なく索引がある場合は、入れ子ループ結合が速いこともあります。',
    `番号の違う用品が同じ箱に入ることもあります。図では${collided.map((item) => `${item.id}番`).join('と')}が同じ箱に入るので、箱の中でもう一度番号を比べます。`,
  ],
  build(svg) {
    label(svg, { x: 14, y: 20, text: '用品', anchor: 'start', tone: 'muted' });
    label(svg, { x: 346, y: 20, text: '貸出', anchor: 'end', tone: 'muted' });
    const line = wire(svg, 'M138 42H222', 'on');
    const productAt = (i) => [14, 28 + i * 25];
    const orderAt = (i) => [222, 28 + i * 25];
    const boxAt = (box) => [14 + box * 84, 204];
    const inBox = (box, k) => [boxAt(box)[0] + 3, 210 + k * 27];
    const resultAt = (i) => [14 + (i % 2) * 169, 304 + Math.floor(i / 2) * 27];

    const boxLayer = group(svg);
    const frames = boxes.map((_, box) => tile(boxLayer.element, { x: boxAt(box)[0], y: 204, w: 80, h: 62, state: 'frame' }));
    boxes.forEach((_, box) => label(boxLayer.element, { x: boxAt(box)[0] + 40, y: 197, text: `余り${box}`, size: 13, tone: 'muted' }));
    const originals = products.map((item, i) => tile(svg, { x: 14, y: productAt(i)[1], w: 124, h: 23, text: `${item.id}　${item.name}` }));
    const copies = products.map((item) => tile(svg, { w: 74, h: 23, text: `${item.id} ${item.name}`, state: 'log', size: 12 }));
    const orderTiles = orders.map((order, i) => tile(svg, { x: 222, y: orderAt(i)[1], w: 124, h: 21, text: `${order.id}番　用品${order.gearId}` }));
    const resultName = label(svg, { x: 14, y: 300, text: 'つないだ結果', size: 12, anchor: 'start', tone: 'muted' });
    const results = probes.map(({ rental: order, match }) => tile(svg, { w: 163, h: 23, text: `${order.id}番　${match.name}`, state: 'good' }));
    const travelers = orders.map((order) => tile(svg, { w: 74, h: 23, text: `用品${order.gearId}`, state: 'on', size: 12.5 }));
    const rule = tile(svg, { x: 146, y: 80, w: 68, h: 46, state: 'bare', size: 13 });
    const counter = tile(svg, { x: 14, y: 389, w: 332, h: 28, state: 'bare', size: 15 });
    const paint = (list, find) => list.forEach((item, i) => item.state(find(i)));

    return (at) => {
      const all = at(1);
      const build = at(2);
      const look = at(3);
      const pair = Math.floor((all - 0.6) / 0.18);
      const comparing = pair >= 0 && pair < allPairs && build < 0;
      const o = Math.floor(pair / products.length);
      const p = pair % products.length;
      const same = comparing && orders[o].gearId === products[p].id;

      line.draw(comparing ? 1 : 0).state(same ? 'good' : 'on');
      if (comparing) line.path(`M138 ${productAt(p)[1] + 11.5}L222 ${orderAt(o)[1] + 10.5}`);

      const building = Math.floor((build - 0.8) / 1.25);
      const probing = look >= 0.4 && look < 0.4 + probes.length * 2.15 ? Math.floor((look - 0.4) / 2.15) : -1;
      const local = probing < 0 ? 0 : look - 0.4 - probing * 2.15;
      paint(originals, (i) => (comparing && i === p ? (same ? 'good' : 'on') : build >= 0 && i === building ? 'on' : 'plain'));
      paint(orderTiles, (i) => (comparing && i === o ? 'on' : i === probing ? 'on' : look > 0.4 + (i + 1) * 2.15 ? 'read' : 'plain'));

      boxLayer.alpha(ramp(build, 0, 0.5));
      copies.forEach((item, i) => {
        const start = 0.8 + i * 1.25;
        const q = ramp(build, start + 0.45, start + 1.15);
        const { id } = products[i];
        const box = boxOf(id);
        const k = boxes[box].findIndex((member) => member.id === id);
        const [x0, y0] = productAt(i);
        const [x1, y1] = inBox(box, k);
        item.alpha(build > start ? 1 : 0).at(mix(mix(x0 + 25, 176, q), mix(176, x1, q), q), mix(y0, y1, q * q));
        const checking = probing >= 0 && local > 0.8 && local < 1.75 && boxOf(orders[probing].gearId) === box;
        item.state(checking ? (orders[probing].gearId === id ? 'good' : 'on') : 'log');
      });
      const key = look < 0 ? products[building]?.id : orders[probing]?.gearId;
      rule.alpha(key === undefined || build < 0 ? 0 : 1);
      if (key !== undefined) rule.text(`${key}→余り${boxOf(key)}`).at(146, look < 0 ? 268 : 80);
      paint(frames, (box) => (probing >= 0 && local > 0.4 && boxOf(orders[probing].gearId) === box ? 'pick' : 'frame'));

      resultName.alpha(ramp(look, 0, 0.4));
      travelers.forEach((item, i) => {
        const [x0, y0] = orderAt(i);
        const [bx] = boxAt(boxOf(orders[i].gearId));
        const down = ramp(local, 0.2, 0.8);
        item.alpha(i === probing && local < 1.75 ? 1 : 0).at(mix(x0 + 25, bx + 3, down), mix(y0, 267, down));
      });
      results.forEach((item, i) => {
        const start = 0.4 + i * 2.15 + 1.45;
        const q = ramp(look, start, start + 0.5);
        const [bx, by] = boxAt(boxOf(orders[i].gearId));
        const [x1, y1] = resultAt(i);
        item.alpha(ramp(look, start, start + 0.2)).at(mix(bx - 20, x1, q), mix(by + 40, y1, q));
      });

      const boxed = probes.reduce((sum, { compared }, i) => sum + (look > 0.4 + i * 2.15 + 0.8 ? compared.length : 0), 0);
      counter.alpha(ramp(all, 0, 0.4));
      if (at(4) >= 0) counter.text(`全部の組 ${allPairs}回　箱を使う ${boxPairs}回`).state('good');
      else if (look >= 0) counter.text(`箱の中で比べた回数 ${boxed}回`).state('bare');
      else counter.text(`全部の組を比べた回数 ${Math.max(0, Math.min(allPairs, pair + 1))}回`).state('bare');
    };
  },
};
