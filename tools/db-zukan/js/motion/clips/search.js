import { chunk, lookupPages, scanPages, storedKeys, TABLE } from '../model.js';
import { group, label, tile, wire } from '../draw.js';
import { linear, mix, ramp } from '../timeline.js';

const { rows, perPage, fanout, target } = TABLE;
const keys = storedKeys(rows);
const pages = chunk(keys, perPage);
const leaves = chunk(keys.toSorted((a, b) => a - b), fanout);
const scanned = scanPages(rows, perPage);
const looked = lookupPages(rows, fanout);
const SIZES = [rows, rows * 100, rows * 10000];
const count = (value) => value.toLocaleString('ja-JP');

export default {
  id: 'index',
  title: '索引で探す',
  term: 'インデックス',
  steps: [
    { name: '探したい記録', sec: 7, text: `会員が${rows}人に増えた店で、会員${target}番を探します。記録は${perPage}人分ずつ${scanned}ページに入り、番号順には並んでいません。` },
    { name: '端から順に読む', sec: 8, text: `索引がないと、最初のページから順に読みます。${target}番が1件だけとは限らないので、最後のページまで読みます。` },
    { name: '索引を作る', sec: 8, text: '索引は、番号を小さい順に並べ、記録のあるページの位置を添えた一覧です。範囲ごとに分け、その上に見出しの段を置きます。' },
    { name: '索引をたどる', sec: 8, text: `見出しから${target}を含む範囲を選び、その中で${target}を見つけます。添えてある位置のページを開くと、記録に着きます。` },
    { name: '読んだページの数', sec: 5, text: `端から読むと${scanned}ページ、索引を使うと見出し、一覧、記録の${looked}ページです。` },
    { name: '記録が増えたとき', sec: 8, text: '端から読む量は、記録の数に比例して増えます。索引は段が少し増えるだけなので、読む量がほとんど増えません。' },
  ],
  notes: [
    'ページは、データベースが一度に読み書きする単位です。',
    '記録を追加、変更、削除するときは、索引も書き直します。索引を増やすほど検索は速くなり、書き込みは遅くなります。',
    `図では、1ページに記録が${perPage}件、索引の見出しが${fanout}件入ることにしました。実際の製品では1ページに数百件の見出しが入ることが多く、段はさらに少なくなります。`,
  ],
  build(svg) {
    const main = group(svg);
    const root = main.element;
    const wires = leaves.map((_, i) => wire(root, `M${56 + i * 83} 62V88`));
    const toPage = pages.findIndex((page) => page.includes(target));
    const slot = pages[toPage].indexOf(target);
    const pageX = (i) => 14 + (i % 4) * 85;
    const pageY = (i) => 216 + Math.floor(i / 4) * 35;
    const leafOf = leaves.findIndex((leaf) => leaf.includes(target));
    const targetSlot = leaves[leafOf].indexOf(target);
    const keyX = (leaf, i) => 18 + leaf * 83 + (i % 4) * 19;
    const keyY = (i) => 92 + Math.floor(i / 4) * 21;

    const question = tile(root, { x: 90, y: 14, w: 180, h: 40, text: `会員 ${target} 番は？`, state: 'on', size: 17 });
    const heads = leaves.map((leaf, i) => tile(root, { x: 17 + i * 83, y: 30, w: 77, h: 32, text: `${leaf[0]}〜${leaf.at(-1)}`, state: 'log' }));
    const leafFrames = leaves.map((_, i) => tile(root, { x: 14 + i * 83, y: 88, w: 82, h: 90, state: 'frame' }));

    const pageTiles = pages.map((_, i) => tile(root, { x: pageX(i), y: pageY(i), w: 78, h: 29 }));
    const cells = pages.map((page, i) => page.map((key, k) => tile(root, { x: pageX(i) + 2 + k * 18.6, y: pageY(i) + 4, w: 18, h: 21, text: key, state: 'bare', size: 13 })));
    const flying = leaves.flatMap((leaf, l) => leaf.map((key, i) => {
      const from = keys.indexOf(key);
      const page = Math.floor(from / perPage);
      return {
        key,
        delay: (l * fanout + i) * 0.035,
        from: [pageX(page) + 2 + (from % perPage) * 18.6, pageY(page) + 4],
        to: [keyX(l, i), keyY(i)],
        tile: tile(root, { w: 18, h: 20, text: key, state: 'bare', size: 12.5 }),
      };
    }));
    const lens = pages[0].map((_, k) => tile(root, { x: 42 + k * 70, y: 92, w: 64, h: 52, size: 24 }));
    const found = label(root, { x: 180, y: 174, size: 15, tone: 'good' });
    label(root, { x: 14, y: 206, text: '会員の表（ページごと）', size: 13, anchor: 'start', tone: 'muted' });
    const pointer = wire(root, `M${keyX(leafOf, targetSlot) + 9} ${keyY(targetSlot) + 20.5}H${14 + leafOf * 83}V197H${pageX(toPage) + 39}V${pageY(toPage)}`, 'on');
    const scoreScan = tile(root, { x: 14, y: 368, w: 163, h: 38 });
    const scoreIndex = tile(root, { x: 183, y: 368, w: 163, h: 38 });

    const board = group(svg);
    const columns = [70, 180, 290];
    ['記録の数', '端から読む', '索引を使う'].forEach((text, i) => label(board.element, { x: columns[i], y: 70, text, tone: 'muted' }));
    const lines = SIZES.map((size, i) => {
      const line = group(board.element).at(0, 95 + i * 92);
      tile(line.element, { x: 14, y: 0, w: 112, h: 68, text: `${count(size)}件`, state: 'bare', size: 16 });
      tile(line.element, { x: 130, y: 0, w: 100, h: 68, text: count(scanPages(size, perPage)), state: 'read', size: 20 });
      tile(line.element, { x: 240, y: 0, w: 100, h: 68, text: count(lookupPages(size, fanout)), state: 'log', size: 26 });
      return line;
    });
    label(board.element, { x: 180, y: 394, text: '数字は、読むページの数', size: 13, tone: 'muted' });

    return (at) => {
      const scan = at(1);
      const read = scan < 0.6 ? 0 : Math.min(scanned, Math.floor((scan - 0.6) / 0.36) + 1);
      const scanning = scan >= 0.6 && at(2) < 0;
      const build = at(2);
      const walk = at(3);
      main.alpha(1 - ramp(at(5), 0, 0.5));
      board.alpha(ramp(at(5), 0.4, 0.9));
      lines.forEach((line, i) => line.alpha(ramp(at(5), 0.6 + i * 1.1, 1.1 + i * 1.1)));

      question.alpha(1 - ramp(build, 0, 0.4));
      lens.forEach((item, k) => {
        const key = pages[Math.max(0, read - 1)][k];
        item.alpha(scanning ? 1 - ramp(scan, 7.4, 7.9) : 0).text(key).state(key === target ? 'good' : 'on');
      });
      const passed = read > toPage;
      found.alpha(scanning && passed ? 1 - ramp(scan, 7.4, 7.9) : 0).text(`${toPage + 1}ページ目で発見。続きも読む`);
      if (read === scanned) found.text(`一致したのは${toPage + 1}ページ目の1件`);

      const opened = walk > 5;
      const current = scanning && read < scanned ? read - 1 : opened ? toPage : -1;
      pageTiles.forEach((item, i) => item.state(i === current ? 'on' : scanning && i < read ? 'read' : 'plain'));
      cells.forEach((page, i) => page.forEach((cell, k) => {
        cell.state(i === toPage && k === slot && ((scanning && passed) || opened) ? 'good' : i === current ? 'bare-on' : 'bare');
      }));

      flying.forEach(({ key, delay, from, to, tile: item }) => {
        const p = ramp(build, 0.6 + delay, 1.6 + delay);
        item.alpha(build > 0.3 ? 1 : 0).at(mix(from[0], to[0], p), mix(from[1], to[1], p));
        item.state(key === target && walk > 3 ? 'good' : p > 0 && p < 1 ? 'log' : 'bare');
      });
      leafFrames.forEach((item, i) => item.alpha(ramp(build, 0.4, 1)).state(walk > 1.9 && i === leafOf ? 'pick' : 'frame'));
      heads.forEach((item, i) => item.alpha(ramp(build, 4.4 + i * 0.25, 4.9 + i * 0.25)).state(walk > 0.6 && i === leafOf ? 'on' : 'log'));
      wires.forEach((item, i) => item.draw(ramp(build, 5.4, 6.2)).state(walk > 1.2 && i === leafOf ? 'on' : 'plain'));
      pointer.draw(ramp(walk, 3.8, 5));

      scoreScan.text(`端から読む ${read}ページ`).state(at(4) >= 0 ? 'read' : 'plain').alpha(linear(scan, 0, 0.4));
      const steps = walk > 5 ? looked : walk > 1.9 ? 2 : walk > 0.6 ? 1 : 0;
      scoreIndex.text(`索引を使う ${steps}ページ`).state(at(4) >= 0 ? 'good' : 'plain').alpha(linear(walk, 0, 0.4));
    };
  },
};
